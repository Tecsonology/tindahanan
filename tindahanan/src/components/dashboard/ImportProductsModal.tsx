import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

interface Category {
  id: string;
  name: string;
}

interface ParsedSize {
  size_name: string;
  price: number;
  stock: number | null;
  is_available: boolean;
  sort_order: number;
}

interface ParsedProductRow {
  rowNumber: number;
  name: string;
  categoryName: string;
  description: string | null;
  price: number;
  stock: number | null;
  status: string;
  is_featured: boolean;
  image_url: string | null;
  sort_order: number;
  sizes: ParsedSize[];
  error?: string;
}

interface ImportProductsModalProps {
  storeId: string;
  storeName: string;
  existingCategories: Category[];
  onClose: () => void;
  onSuccess: () => void;
}

const VALID_STATUSES = new Set(["available", "soldout", "hidden"]);

const parseBoolean = (val: unknown): boolean => {
  if (typeof val === "boolean") return val;
  const s = String(val ?? "").trim().toLowerCase();
  return ["true", "1", "yes", "y"].includes(s);
};

const parseNullableNumber = (val: unknown): number | null => {
  if (val === null || val === undefined || String(val).trim() === "") {
    return null;
  }
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

const parseSizes = (raw: unknown): ParsedSize[] => {
  const str = String(raw ?? "").trim();
  if (!str) return [];

  return str
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part, index) => {
      const [sizeNameRaw, priceRaw, stockRaw] = part
        .split(":")
        .map((s) => s.trim());
      const price = Number(priceRaw);
      if (!sizeNameRaw || !Number.isFinite(price) || price < 0) {
        return null;
      }
      return {
        size_name: sizeNameRaw,
        price,
        stock: parseNullableNumber(stockRaw),
        is_available: true,
        sort_order: index,
      };
    })
    .filter((s): s is ParsedSize => s !== null);
};

export default function ImportProductsModal({
  storeId,
  storeName,
  existingCategories,
  onClose,
  onSuccess,
}: ImportProductsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ParsedProductRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [parseError, setParseError] = useState("");
  const [importError, setImportError] = useState("");

  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        name: "Iced Caramel Macchiato",
        category: "Beverages",
        description: "Espresso with steamed milk and caramel drizzle.",
        price: 140,
        stock: 50,
        status: "available",
        is_featured: "yes",
        image_url: "",
        sort_order: 1,
        sizes: "Regular:140:20|Large:170:30",
      },
      {
        name: "Chocolate Croissant",
        category: "Pastries",
        description: "Flaky butter croissant filled with dark chocolate.",
        price: 95,
        stock: 15,
        status: "available",
        is_featured: "no",
        image_url: "",
        sort_order: 2,
        sizes: "",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    worksheet["!cols"] = [
      { wch: 26 },
      { wch: 16 },
      { wch: 45 },
      { wch: 10 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 28 },
      { wch: 10 },
      { wch: 30 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Products");
    XLSX.writeFile(workbook, "mineyu-products-template.xlsx");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParseError("");
    setImportError("");
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        throw new Error("The uploaded file has no sheets.");
      }

      const worksheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        worksheet,
        { defval: "" }
      );

      if (rawRows.length === 0) {
        throw new Error("No product rows found in the spreadsheet.");
      }

      const parsed: ParsedProductRow[] = rawRows.map((raw, idx) => {
        // Normalize headers to lowercase
        const normalized: Record<string, unknown> = {};
        Object.keys(raw).forEach((key) => {
          normalized[key.trim().toLowerCase()] = raw[key];
        });

        const name = String(normalized.name ?? "").trim();
        const categoryName = String(normalized.category ?? "").trim();
        const description =
          String(normalized.description ?? "").trim() || null;
        const rawPrice = Number(normalized.price);
        const stock = parseNullableNumber(normalized.stock);
        const rawStatus = String(normalized.status ?? "available")
          .trim()
          .toLowerCase();
        const status = VALID_STATUSES.has(rawStatus) ? rawStatus : "available";
        const is_featured = parseBoolean(normalized.is_featured);
        const image_url = String(normalized.image_url ?? "").trim() || null;
        const sort_order = parseNullableNumber(normalized.sort_order) ?? idx;
        const sizes = parseSizes(normalized.sizes);

        const errors: string[] = [];
        if (!name) errors.push("Missing name");
        if (!Number.isFinite(rawPrice) || rawPrice < 0) {
          errors.push("Invalid price");
        }

        return {
          rowNumber: idx + 2, // +2 because row 1 is the Excel header
          name,
          categoryName,
          description,
          price: Number.isFinite(rawPrice) ? rawPrice : 0,
          stock,
          status,
          is_featured,
          image_url,
          sort_order,
          sizes,
          error: errors.length > 0 ? errors.join(", ") : undefined,
        };
      });

      setRows(parsed);
    } catch (err) {
      setRows([]);
      setParseError(
        err instanceof Error ? err.message : "Failed to read Excel file."
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const validRows = rows.filter((r) => !r.error);
  const invalidCount = rows.length - validRows.length;

  const handleImport = async () => {
    if (validRows.length === 0) return;

    try {
      setImporting(true);
      setImportError("");

      // 1. Build a case-insensitive map of existing categories
      const categoryMap = new Map<string, string>();
      existingCategories.forEach((cat) => {
        categoryMap.set(cat.name.trim().toLowerCase(), cat.id);
      });

      // 2. Find & create any missing categories
      const missingCategoryNames = Array.from(
        new Set(
          validRows
            .map((r) => r.categoryName)
            .filter(
              (name) => name && !categoryMap.has(name.trim().toLowerCase())
            )
        )
      );

      if (missingCategoryNames.length > 0) {
        const newCategoriesPayload = missingCategoryNames.map(
          (name, index) => ({
            store_id: storeId,
            name,
            sort_order: existingCategories.length + index,
            is_active: true,
          })
        );

        const { data: createdCategories, error: catError } = await supabase
          .from("categories")
          .insert(newCategoriesPayload)
          .select("id, name");

        if (catError) throw catError;

        (createdCategories || []).forEach((cat) => {
          categoryMap.set(cat.name.trim().toLowerCase(), cat.id);
        });
      }

      // 3. Insert products
      const productsPayload = validRows.map((row) => ({
        store_id: storeId,
        category_id: row.categoryName
          ? categoryMap.get(row.categoryName.trim().toLowerCase()) ?? null
          : null,
        name: row.name,
        description: row.description,
        image_url: row.image_url,
        price: row.price,
        status: row.status,
        stock: row.stock,
        is_featured: row.is_featured,
        sort_order: row.sort_order,
      }));

      const { data: insertedProducts, error: productError } = await supabase
        .from("products")
        .insert(productsPayload)
        .select("id");

      if (productError) throw productError;

      // 4. Insert product_sizes if present
      if (insertedProducts && insertedProducts.length === validRows.length) {
        const sizesPayload: Array<{
          product_id: string;
          size_name: string;
          price: number;
          stock: number | null;
          is_available: boolean;
          sort_order: number;
        }> = [];

        validRows.forEach((row, index) => {
          const productId = insertedProducts[index].id;
          row.sizes.forEach((size) => {
            sizesPayload.push({
              product_id: productId,
              size_name: size.size_name,
              price: size.price,
              stock: size.stock,
              is_available: size.is_available,
              sort_order: size.sort_order,
            });
          });
        });

        if (sizesPayload.length > 0) {
          const { error: sizeError } = await supabase
            .from("product_sizes")
            .insert(sizesPayload);

          if (sizeError) throw sizeError;
        }
      }

      onSuccess();
    } catch (err) {
      console.error("Import failed:", err);
      setImportError(
        err instanceof Error ? err.message : "Failed to import products."
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-3xl border border-slate-200/80 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-500/15">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Import Products from Excel
              </h2>
              <p className="text-xs text-slate-500">
                Bulk upload products into {storeName}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Template Banner */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Need a formatting guide?
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Download the template with example rows. New categories are
                created automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:text-orange-600"
            >
              <Download size={14} />
              Download Template
            </button>
          </div>

          {/* File Upload Area */}
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/40 px-6 py-8 text-center transition hover:border-orange-400 hover:bg-orange-50/30">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
              disabled={importing}
            />
            <Upload className="mb-2.5 h-7 w-7 text-orange-500" />
            <p className="text-sm font-semibold text-slate-900">
              {fileName ? `Selected: ${fileName}` : "Click to upload Excel file"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Supports .xlsx, .xls, and .csv
            </p>
          </label>

          {/* Errors */}
          {(parseError || importError) && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{parseError || importError}</span>
            </div>
          )}

          {/* Preview Table */}
          {rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 size={14} />
                  {validRows.length} valid{" "}
                  {validRows.length === 1 ? "product" : "products"} ready
                </span>
                {invalidCount > 0 && (
                  <span className="font-semibold text-rose-600">
                    {invalidCount} row(s) will be skipped due to errors
                  </span>
                )}
              </div>

              <div className="max-h-60 overflow-auto rounded-2xl border border-slate-200/80">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">Name</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Price</th>
                      <th className="px-3 py-2.5">Sizes</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={row.error ? "bg-rose-50/50" : "bg-white"}
                      >
                        <td className="px-3 py-2 tabular-nums text-slate-400">
                          {row.rowNumber}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {row.name || (
                            <span className="text-rose-600">Missing</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {row.categoryName || "Uncategorized"}
                        </td>
                        <td className="px-3 py-2 tabular-nums text-slate-900">
                          ₱{row.price.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-slate-500">
                          {row.sizes.length > 0
                            ? `${row.sizes.length} size(s)`
                            : "—"}
                        </td>
                        <td className="px-3 py-2">
                          {row.error ? (
                            <span className="font-semibold text-rose-600">
                              {row.error}
                            </span>
                          ) : (
                            <span className="capitalize text-emerald-700">
                              {row.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 p-6">
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || validRows.length === 0}
            onClick={() => void handleImport()}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {importing ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload size={16} />
                Import {validRows.length > 0 ? validRows.length : ""} Products
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

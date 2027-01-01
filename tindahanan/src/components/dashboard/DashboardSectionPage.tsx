import { useLocation, Link } from "react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";

import {
  Store,
  Package,
  Tags,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  Settings,
  ArrowLeft,
  ExternalLink,
  Plus,
  RefreshCw,
  X,
  Bell,
  Pencil,
  Trash2,
  CreditCard,
  ShieldCheck,
  Clock3,
  AlertCircle,
  Check,
  MapPin,
  Phone,
  Mail,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  Search,
  TrendingUp,
  TrendingDown,
  Wallet,
  ShoppingBag,
  Percent,
  Calendar,
  Truck,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";

import type { ElementType } from "react";
import type { StoreIndustry, StorefrontTemplate } from "../../types";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";
import MyStoreSection from "../store/MyStoreSection";

// ============================================
// TYPES
// ============================================

interface Category {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

interface ProductSize {
  id: string;
  product_id: string;
  size_name: string;
  price: number;
  stock: number | null;
  is_available: boolean;
  sort_order: number;
}

interface Product {
  id: string;
  store_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  images: string[] | null;
  price: number;
  status: string;
  stock: number | null;
  is_featured: boolean;
  sort_order: number;
}

interface ProductWithDetails extends Product {
  categoryName: string;
  sizes: ProductSize[];
}

interface OrderRecord {
  id: string;
  store_id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  delivery_method: string | null;
  delivery_address: string | null;
  payment_method: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  notes: string | null;
  status: string;
  payment_status: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  size_name: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  item_note: string | null;
}

interface StorePaymentAccount {
  id: string;
  store_id: string;
  provider: string;
  account_id: string | null;
  connection_status:
    | "not_connected"
    | "pending"
    | "connected"
    | "disconnected"
    | "restricted";
  gcash_enabled: boolean;
  connected_at: string | null;
  created_at: string;
  updated_at: string;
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

interface ParsedCategoryRow {
  rowNumber: number;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  isDuplicate?: boolean;
  error?: string;
}

type AnalyticsTimeRange = "7d" | "30d" | "90d" | "all";

// ============================================
// DASHBOARD SECTIONS
// ============================================

const sections: Record<
  string,
  {
    title: string;
    description: string;
    icon: ElementType;
    features: string[];
  }
> = {
  store: {
    title: "My Stores",
    description:
      "Browse your store collection, switch active stores, or open store settings.",
    icon: Store,
    features: [
      "View all stores in your account",
      "Switch active store context",
      "Open store settings per store",
      "Visit live storefronts",
    ],
  },
  "store-settings": {
    title: "Store Settings",
    description: "Manage your store profile and online storefront.",
    icon: Settings,
    features: [
      "Store name and description",
      "Store logo and cover image",
      "Store URL and branding",
      "Delivery and payment settings",
    ],
  },
  products: {
    title: "Products",
    description: "Manage the products available in your online store.",
    icon: Package,
    features: [
      "Add new products",
      "Edit product information",
      "Manage prices and product options",
      "Update product availability",
    ],
  },
  categories: {
    title: "Categories",
    description: "Organize your products into categories.",
    icon: Tags,
    features: [
      "Create categories",
      "Edit category details",
      "Upload category images",
      "Organize your catalog",
    ],
  },
  orders: {
    title: "Orders",
    description: "Monitor and manage customer orders in real time.",
    icon: ShoppingCart,
    features: [
      "View incoming orders",
      "Update order statuses",
      "Review order details",
      "Track transactions",
    ],
  },
  customers: {
    title: "Customers",
    description: "Manage your store's customer information.",
    icon: Users,
    features: [
      "View customer records",
      "Review customer orders",
      "Track purchase history",
      "View customer details",
    ],
  },
  analytics: {
    title: "Analytics",
    description: "Understand your store's business performance.",
    icon: ChartNoAxesCombined,
    features: [
      "Revenue reports",
      "Sales performance",
      "Best-selling products",
      "Order statistics",
    ],
  },
  payments: {
    title: "Payment Settings",
    description: "Connect and manage payment processing for this store.",
    icon: CreditCard,
    features: [
      "Connect your store's PayMongo account",
      "Accept GCash payments online",
      "Receive payment confirmations automatically",
      "Manage your payment connection",
    ],
  },
  settings: {
    title: "Settings",
    description: "Configure your MineYu account and store.",
    icon: Settings,
    features: [
      "Account information",
      "Store preferences",
      "Team and member settings",
      "Subscription information",
    ],
  },
};

// ============================================
// HELPERS
// ============================================

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(price);

const formatCompactPrice = (price: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(price);

const getProductImage = (product: Product) =>
  product.image_url || product.images?.[0] || null;

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));

type IndustryCatalogExample = {
  optionLabel: string;
  productName: string;
  categoryName: string;
  description: string;
  price: number;
  options: string;
  categories: Array<{ name: string; description: string }>;
};

const INDUSTRY_CATALOG_EXAMPLES: Record<StoreIndustry, IndustryCatalogExample> = {
  food_beverage: {
    optionLabel: "Variants",
    productName: "Iced Coffee",
    categoryName: "Coffee",
    description: "Freshly prepared iced coffee.",
    price: 59,
    options: "Hot:59:|Iced:69:",
    categories: [
      { name: "Coffee", description: "Hot and iced coffee selections." },
      { name: "Milk Tea", description: "Milk tea drinks and signature blends." },
      { name: "Snacks", description: "Snacks and light bites." },
    ],
  },
  fashion_apparel: {
    optionLabel: "Sizes",
    productName: "Classic T-Shirt",
    categoryName: "Tops",
    description: "Everyday apparel in multiple sizes.",
    price: 399,
    options: "Small:399:|Medium:399:|Large:429:|XL:449:",
    categories: [
      { name: "Tops", description: "Shirts, blouses, and other tops." },
      { name: "Bottoms", description: "Pants, shorts, and skirts." },
      { name: "Accessories", description: "Fashion accessories and add-ons." },
    ],
  },
  beauty_personal_care: {
    optionLabel: "Variants",
    productName: "Daily Moisturizer",
    categoryName: "Skincare",
    description: "Daily moisturizer for personal care.",
    price: 299,
    options: "30ml:299:|50ml:449:|100ml:799:",
    categories: [
      { name: "Skincare", description: "Skincare and facial care products." },
      { name: "Hair Care", description: "Hair care and styling products." },
      { name: "Body Care", description: "Bath and body care essentials." },
    ],
  },
  health_wellness: {
    optionLabel: "Pack Options",
    productName: "Wellness Pack",
    categoryName: "Wellness",
    description: "Wellness product with different pack options.",
    price: 250,
    options: "30 Pieces:250:|60 Pieces:450:",
    categories: [
      { name: "Wellness", description: "General wellness products." },
      { name: "Personal Care", description: "Personal care essentials." },
      { name: "Fitness", description: "Fitness and activity essentials." },
    ],
  },
  electronics_gadgets: {
    optionLabel: "Options",
    productName: "Wireless Earbuds",
    categoryName: "Audio",
    description: "Wireless audio accessory.",
    price: 1299,
    options: "Black:1299:|White:1299:",
    categories: [
      { name: "Audio", description: "Headphones, speakers, and audio gear." },
      { name: "Accessories", description: "Device accessories and add-ons." },
      { name: "Gadgets", description: "Electronic gadgets and devices." },
    ],
  },
  home_living: {
    optionLabel: "Options",
    productName: "Storage Organizer",
    categoryName: "Home Organization",
    description: "Practical organizer for everyday home use.",
    price: 249,
    options: "Small:249:|Large:399:|Set of 2:449:",
    categories: [
      { name: "Home Organization", description: "Storage and organization items." },
      { name: "Kitchen", description: "Kitchen tools and essentials." },
      { name: "Decor", description: "Home decor and accents." },
    ],
  },
  grocery_convenience: {
    optionLabel: "Pack Sizes",
    productName: "Ground Coffee",
    categoryName: "Pantry",
    description: "Ground coffee available in different pack sizes.",
    price: 120,
    options: "250g:120:|500g:220:|1kg:410:",
    categories: [
      { name: "Pantry", description: "Pantry and dry goods." },
      { name: "Beverages", description: "Drinks and beverage products." },
      { name: "Household", description: "Everyday household essentials." },
    ],
  },
  retail_general: {
    optionLabel: "Options",
    productName: "Everyday Item",
    categoryName: "General",
    description: "A sample item for your store catalog.",
    price: 199,
    options: "Standard:199:|Premium:249:",
    categories: [
      { name: "General", description: "General merchandise and everyday items." },
      { name: "Accessories", description: "Accessories and add-ons." },
      { name: "New Arrivals", description: "Recently added products." },
    ],
  },
  arts_crafts_gifts: {
    optionLabel: "Options",
    productName: "Personalized Gift Set",
    categoryName: "Gifts",
    description: "A customizable gift item for special occasions.",
    price: 350,
    options: "Standard:350:|Gift Set:550:|Custom:650:",
    categories: [
      { name: "Gifts", description: "Gift items for different occasions." },
      { name: "Handmade", description: "Handmade and crafted products." },
      { name: "Personalized", description: "Custom and personalized creations." },
    ],
  },
  services: {
    optionLabel: "Packages",
    productName: "Basic Service Package",
    categoryName: "Packages",
    description: "A service offering with selectable packages.",
    price: 500,
    options: "Basic:500:|Standard:900:|Premium:1500:",
    categories: [
      { name: "Packages", description: "Service packages and bundles." },
      { name: "Consultation", description: "Consultation and advisory services." },
      { name: "Other Services", description: "Additional service offerings." },
    ],
  },
  other: {
    optionLabel: "Options",
    productName: "Sample Product",
    categoryName: "General",
    description: "A sample item for your store catalog.",
    price: 100,
    options: "Standard:100:|Premium:150:",
    categories: [
      { name: "General", description: "General products and offerings." },
      { name: "Featured", description: "Featured items and offerings." },
      { name: "Other", description: "Other store offerings." },
    ],
  },
};

const getIndustryCatalogExample = (
  industry?: StoreIndustry
): IndustryCatalogExample =>
  INDUSTRY_CATALOG_EXAMPLES[industry ?? "other"] ??
  INDUSTRY_CATALOG_EXAMPLES.other;

const createCategorySlug = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const resolveSectionKey = (pathname: string): string => {
  const normalized = pathname.replace(/\/+$/, "");
  if (normalized.endsWith("/dashboard/store/settings")) {
    return "store-settings";
  }
  return normalized.split("/").pop() || "";
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-700 ring-amber-600/20";
    case "confirmed":
      return "bg-sky-50 text-sky-700 ring-sky-600/20";
    case "preparing":
      return "bg-orange-50 text-orange-700 ring-orange-600/20";
    case "ready":
      return "bg-violet-50 text-violet-700 ring-violet-600/20";
    case "delivering":
      return "bg-indigo-50 text-indigo-700 ring-indigo-600/20";
    case "completed":
      return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
    case "cancelled":
      return "bg-rose-50 text-rose-700 ring-rose-600/20";
    default:
      return "bg-slate-100 text-slate-600 ring-slate-500/20";
  }
};

const orderStatusTransitions: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["delivering", "completed", "cancelled"],
  delivering: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

const VALID_PRODUCT_STATUSES = new Set(["available", "soldout", "hidden"]);

const parseBoolean = (val: unknown, defaultValue = false): boolean => {
  if (typeof val === "boolean") return val;
  const s = String(val ?? "").trim().toLowerCase();
  if (!s) return defaultValue;
  if (["true", "1", "yes", "y", "active"].includes(s)) return true;
  if (["false", "0", "no", "n", "inactive"].includes(s)) return false;
  return defaultValue;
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

const extractSheetRowsByHeader = (
  worksheet: XLSX.WorkSheet,
  requiredColumns: string[]
): {
  headerRowIndex: number;
  rows: Array<{ rowNumber: number; normalized: Record<string, unknown> }>;
} => {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: "",
  });

  const headerRowIndex = matrix.findIndex((row) => {
    const cells = row.map((cell) => String(cell ?? "").trim().toLowerCase());
    return requiredColumns.every((col) => cells.includes(col));
  });

  if (headerRowIndex === -1) {
    throw new Error(
      `Could not find a header row containing: ${requiredColumns.join(", ")}.`
    );
  }

  const headers = matrix[headerRowIndex].map((cell) =>
    String(cell ?? "").trim().toLowerCase()
  );

  const rows: Array<{
    rowNumber: number;
    normalized: Record<string, unknown>;
  }> = [];

  matrix.slice(headerRowIndex + 1).forEach((rawRow, idx) => {
    const normalized: Record<string, unknown> = {};
    headers.forEach((header, colIdx) => {
      if (header) normalized[header] = rawRow[colIdx] ?? "";
    });

    const hasAnyValue = Object.values(normalized).some(
      (v) => String(v ?? "").trim() !== ""
    );
    if (!hasAnyValue) return;

    const firstColValue = String(normalized.name ?? "").trim().toLowerCase();
    if (
      firstColValue.startsWith("total") ||
      firstColValue.includes("average")
    ) {
      return;
    }

    rows.push({
      rowNumber: headerRowIndex + idx + 2,
      normalized,
    });
  });

  return { headerRowIndex, rows };
};

const RANGE_DAYS: Record<Exclude<AnalyticsTimeRange, "all">, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

// ============================================
// COMPONENT
// ============================================


const STOREFRONT_TEMPLATES: Array<{
  id: StorefrontTemplate;
  name: string;
  description: string;
  mood: string;
  swatches: string[];
}> = [
  { id: "bistro", name: "Bistro", description: "Warm, inviting and food-first.", mood: "Warm dining", swatches: ["#183c2b", "#d97706", "#f7f1e7"] },
  { id: "boutique", name: "Boutique", description: "Editorial layouts with refined product focus.", mood: "Editorial", swatches: ["#282522", "#b49a78", "#f7f4ef"] },
  { id: "beauty", name: "Beauty", description: "Soft, elegant and polished.", mood: "Soft elegance", swatches: ["#80536b", "#d9a7b9", "#fff3f7"] },
  { id: "tech", name: "Tech", description: "Bold contrast for gadgets and electronics.", mood: "Dark modern", swatches: ["#101827", "#39c6d8", "#dce7f7"] },
  { id: "market", name: "Market", description: "Fresh, clear and easy to browse.", mood: "Fresh market", swatches: ["#28613b", "#8bbd69", "#f2f8ef"] },
  { id: "living", name: "Living", description: "Calm, minimal and lifestyle-led.", mood: "Natural minimal", swatches: ["#554536", "#b99a76", "#f3eee6"] },
];

type TemplatePreviewProduct = { name: string; price: number; image_url: string | null };

function StorefrontTemplatePicker({
  store,
  onApplied,
}: {
  store: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
    storefront_template?: StorefrontTemplate | null;
  };
  onApplied?: (template: StorefrontTemplate) => void;
}) {
  const [savedTemplate, setSavedTemplate] = useState<StorefrontTemplate>(
    store.storefront_template ?? "bistro"
  );
  const [previewTemplate, setPreviewTemplate] = useState<StorefrontTemplate>(
    store.storefront_template ?? "bistro"
  );
  const [previewProducts, setPreviewProducts] = useState<TemplatePreviewProduct[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    supabase
      .from("products")
      .select("name, price, image_url")
      .eq("store_id", store.id)
      .neq("status", "hidden")
      .order("sort_order", { ascending: true })
      .limit(3)
      .then(({ data, error: fetchError }) => {
        if (!active) return;
        if (fetchError) {
          console.error("Unable to load storefront preview products:", fetchError);
          return;
        }
        setPreviewProducts((data ?? []) as TemplatePreviewProduct[]);
      });
    return () => { active = false; };
  }, [store.id]);

  useEffect(() => {
    setSavedTemplate(store.storefront_template ?? "bistro");
    setPreviewTemplate(store.storefront_template ?? "bistro");
  }, [store.id, store.storefront_template]);

  const activeTemplate = STOREFRONT_TEMPLATES.find((item) => item.id === previewTemplate)!;
  const hasChanges = previewTemplate !== savedTemplate;

  const applyTemplate = async () => {
    setSaving(true);
    setError("");
    setNotice("");
    const { error: updateError } = await supabase
      .from("stores")
      .update({ storefront_template: previewTemplate })
      .eq("id", store.id);
    setSaving(false);
    if (updateError) {
      console.error("Unable to apply storefront template:", updateError);
      setError(updateError.message || "Unable to apply this template.");
      return;
    }
    setSavedTemplate(previewTemplate);
    onApplied?.(previewTemplate);
    setNotice(`${activeTemplate.name} template is now live on your storefront.`);
  };

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-orange-600">
            <Sparkles size={14} /> Storefront appearance
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">Choose your storefront template</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            All six designs are available to every industry. Preview your store before applying a design.
          </p>
        </div>
        <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          Live template: {STOREFRONT_TEMPLATES.find((item) => item.id === savedTemplate)?.name}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {STOREFRONT_TEMPLATES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => { setPreviewTemplate(item.id); setNotice(""); setError(""); }}
            className={`overflow-hidden rounded-2xl border text-left transition hover:-translate-y-0.5 hover:shadow-md ${
              previewTemplate === item.id ? "border-orange-400 ring-2 ring-orange-100" : "border-slate-200"
            }`}
          >
            <div className={`template-swatch template-swatch-${item.id} flex h-28 items-end gap-2 p-3`}>
              <div className="h-14 w-14 rounded-lg bg-white/80 shadow-sm" />
              <div className="flex-1 space-y-2 pb-1">
                <div className="h-2 w-3/4 rounded-full bg-current opacity-60" />
                <div className="h-2 w-1/2 rounded-full bg-current opacity-30" />
                <div className="flex gap-1.5">
                  <div className="h-7 flex-1 rounded-md bg-white/70" />
                  <div className="h-7 flex-1 rounded-md bg-white/50" />
                </div>
              </div>
              <span className="absolute" />
            </div>
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{item.name}</span>
                {previewTemplate === item.id && <span className="rounded-full bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-700">PREVIEWING</span>}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Live preview</p>
            <p className="text-sm font-semibold text-slate-900">{activeTemplate.name} · {store.name}</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">Preview only — not published</span>
        </div>
        <div className={`template-live-preview template-preview-${previewTemplate} p-4 sm:p-6`}>
          <div className="mx-auto max-w-3xl">
            <div className="flex items-center gap-3">
              {store.logo ? <img src={store.logo} alt="" className="h-11 w-11 rounded-xl object-cover" /> : <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-black/10 text-lg font-bold">{store.name.slice(0,1).toUpperCase()}</div>}
              <div className="min-w-0">
                <p className="truncate text-base font-bold">{store.name}</p>
                <p className="text-[10px] opacity-65">Your online store</p>
              </div>
            </div>
            <div className="my-5 rounded-2xl border border-current/10 bg-white/30 p-4 sm:p-6">
              <p className="text-[10px] font-bold uppercase tracking-[.2em] opacity-60">{activeTemplate.mood}</p>
              <h3 className="mt-2 text-2xl font-bold sm:text-3xl">Discover something<br />you’ll love.</h3>
              <p className="mt-2 max-w-md text-xs opacity-70">A fresh storefront experience, built around {store.name}.</p>
              <div className="mt-4 inline-flex rounded-full bg-current px-4 py-2 text-[10px] font-bold text-white">EXPLORE COLLECTION</div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {(previewProducts.length ? previewProducts : [
                { name: "Featured item", price: 299, image_url: null },
                { name: "Customer favorite", price: 450, image_url: null },
                { name: "New arrival", price: 199, image_url: null },
              ]).map((product, index) => (
                <div key={`${product.name}-${index}`} className="overflow-hidden rounded-xl border border-current/10 bg-white/80 text-slate-800 shadow-sm">
                  {product.image_url ? <img src={product.image_url} alt={product.name} className="aspect-square w-full object-cover" /> : <div className="aspect-square bg-black/5" />}
                  <div className="p-2">
                    <p className="line-clamp-1 text-[10px] font-semibold">{product.name}</p>
                    <p className="mt-1 text-[10px] font-bold">₱{Number(product.price).toLocaleString("en-PH")}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      {notice && <p role="status" className="text-sm font-medium text-emerald-700">{notice}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">{hasChanges ? `You're previewing ${activeTemplate.name}. Apply it to publish this design.` : "Your selected template is currently applied."}</p>
        <button type="button" onClick={applyTemplate} disabled={!hasChanges || saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-45">
          {saving ? <RefreshCw size={16} className="animate-spin" /> : <Check size={16} />}
          {saving ? "Applying..." : "Apply template"}
        </button>
      </div>
      <style>{`
        .template-swatch{position:relative;justify-content:space-between}
        .template-swatch-bistro{background:#e9e1d3;color:#254631}
        .template-swatch-boutique{background:#eee9e1;color:#342e28}
        .template-swatch-beauty{background:#f7e6ed;color:#80536b}
        .template-swatch-tech{background:#111b2c;color:#54d4e4}
        .template-swatch-market{background:#e4f0dc;color:#28613b}
        .template-swatch-living{background:#e8dfd2;color:#554536}
        .template-preview-bistro{background:#f7f1e7;color:#183c2b}
        .template-preview-boutique{background:#f7f4ef;color:#282522}
        .template-preview-beauty{background:#fff3f7;color:#80536b}
        .template-preview-tech{background:#101827;color:#e7f3ff}
        .template-preview-market{background:#f2f8ef;color:#28613b}
        .template-preview-living{background:#f3eee6;color:#554536}
        .template-preview-boutique .template-live-preview h3,.template-preview-living h3{font-family:Georgia,serif}
        .template-preview-tech .template-live-preview{}
      `}</style>
    </section>
  );
}


function DashboardSectionPage() {
  const location = useLocation();
  const sectionKey = resolveSectionKey(location.pathname);
  const section = sections[sectionKey];

  const storeContext = useDashboardStore() as ReturnType<
    typeof useDashboardStore
  > & {
    stores?: Array<{
      id: string;
      name: string;
      slug: string;
      industry?: StoreIndustry;
      logo?: string | null;
      logo_url?: string | null;
      description?: string | null;
    }>;
    setSelectedStore?: (store: unknown) => void;
    selectStore?: (storeId: string) => void;
  };

  const { selectedStore, loading: storeLoading } = storeContext;
  const storeCollection =
    storeContext.stores && storeContext.stores.length > 0
      ? storeContext.stores
      : selectedStore
        ? [selectedStore]
        : [];

  const handleSelectStore = (store: (typeof storeCollection)[number]) => {
    if (typeof storeContext.setSelectedStore === "function") {
      storeContext.setSelectedStore(store);
    } else if (typeof storeContext.selectStore === "function") {
      storeContext.selectStore(store.id);
    }
  };

  const industryExample = getIndustryCatalogExample(selectedStore?.industry);

  // Products & Categories
  const [products, setProducts] = useState<ProductWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [productToDelete, setProductToDelete] =
    useState<ProductWithDetails | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(
    null
  );
  const [deleteError, setDeleteError] = useState("");
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null
  );
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(
    null
  );
  const [deleteCategoryError, setDeleteCategoryError] = useState("");

  // Excel Product Import Modal State
  const [showImportModal, setShowImportModal] = useState(false);
  const importFileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFileName, setImportFileName] = useState("");
  const [importRows, setImportRows] = useState<ParsedProductRow[]>([]);
  const [importParseError, setImportParseError] = useState("");
  const [importSubmitError, setImportSubmitError] = useState("");
  const [importingProducts, setImportingProducts] = useState(false);

  // Excel Category Import Modal State
  const [showCategoryImportModal, setShowCategoryImportModal] = useState(false);
  const catImportFileInputRef = useRef<HTMLInputElement | null>(null);
  const [catImportFileName, setCatImportFileName] = useState("");
  const [catImportRows, setCatImportRows] = useState<ParsedCategoryRow[]>([]);
  const [catImportParseError, setCatImportParseError] = useState("");
  const [catImportSubmitError, setCatImportSubmitError] = useState("");
  const [importingCategories, setImportingCategories] = useState(false);

  // Orders & Analytics
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItemRecord[]>([]);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsTimeRange>("30d");
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);

  // Realtime notification
  const [newOrderNotification, setNewOrderNotification] = useState<
    string | null
  >(null);

  // General
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Payment Settings
  const [paymentAccount, setPaymentAccount] =
    useState<StorePaymentAccount | null>(null);
  const [paymentAccountLoading, setPaymentAccountLoading] = useState(false);
  const [paymentAccountError, setPaymentAccountError] = useState("");

  // ==========================================
  // FETCH DATA FOR SELECTED STORE
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchSectionData = async () => {
      if (storeLoading) return;

      if (sectionKey === "store") {
        setLoading(false);
        setError("");
        return;
      }

      if (!selectedStore) {
        setProducts([]);
        setCategories([]);
        setOrders([]);
        setOrderItems([]);
        setNewOrderNotification(null);
        setError("Please select a store first.");
        setLoading(false);
        return;
      }

      if (!["products", "categories", "orders", "analytics"].includes(sectionKey)) {
        setLoading(false);
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");
        setProducts([]);
        setCategories([]);
        setOrders([]);
        setOrderItems([]);

        const storeId = selectedStore.id;

        if (sectionKey === "products") {
          const { data: productData, error: productError } = await supabase
            .from("products")
            .select("*")
            .eq("store_id", storeId)
            .order("sort_order", { ascending: true });

          if (productError) throw productError;

          const productIds = (productData || []).map((p) => p.id);

          const [{ data: categoryData, error: categoryError }, sizeResult] =
            await Promise.all([
              supabase
                .from("categories")
                .select("*")
                .eq("store_id", storeId)
                .order("sort_order", { ascending: true }),
              productIds.length > 0
                ? supabase
                    .from("product_sizes")
                    .select("*")
                    .in("product_id", productIds)
                    .order("sort_order", { ascending: true })
                : Promise.resolve({ data: [] as ProductSize[], error: null }),
            ]);

          if (categoryError) throw categoryError;
          if (sizeResult.error) throw sizeResult.error;
          if (cancelled) return;

          const categoryList = (categoryData || []) as Category[];
          const sizeList = (sizeResult.data || []) as ProductSize[];

          const formattedProducts: ProductWithDetails[] = (
            (productData || []) as Product[]
          ).map((product) => ({
            ...product,
            categoryName:
              categoryList.find((c) => c.id === product.category_id)?.name ||
              "Uncategorized",
            sizes: sizeList.filter((s) => s.product_id === product.id),
          }));

          setCategories(categoryList);
          setProducts(formattedProducts);
        }

        if (sectionKey === "categories") {
          const { data, error: categoryError } = await supabase
            .from("categories")
            .select("*")
            .eq("store_id", storeId)
            .order("sort_order", { ascending: true });

          if (categoryError) throw categoryError;
          if (cancelled) return;

          setCategories((data || []) as Category[]);
        }

        if (sectionKey === "orders" || sectionKey === "analytics") {
          const { data: orderData, error: orderError } = await supabase
            .from("orders")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: false });

          if (orderError) throw orderError;

          const orderList: OrderRecord[] = (orderData || []).map((order) => ({
            ...order,
            subtotal: Number(order.subtotal),
            delivery_fee: Number(order.delivery_fee),
            total: Number(order.total),
            is_read: Boolean(order.is_read),
          })) as OrderRecord[];

          const orderIds = orderList.map((o) => o.id);
          let itemList: OrderItemRecord[] = [];

          if (orderIds.length > 0) {
            const { data: itemData, error: itemError } = await supabase
              .from("order_items")
              .select("*")
              .in("order_id", orderIds)
              .order("created_at", { ascending: true });

            if (itemError) throw itemError;

            itemList = (itemData || []).map((item) => ({
              ...item,
              quantity: Number(item.quantity),
              unit_price: Number(item.unit_price),
              subtotal: Number(item.subtotal),
            })) as OrderItemRecord[];
          }

          if (cancelled) return;

          setOrders((currentOrders) => {
            const merged = new Map(currentOrders.map((o) => [o.id, o]));
            orderList.forEach((order) => {
              if (!merged.has(order.id)) merged.set(order.id, order);
            });
            return Array.from(merged.values()).sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );
          });

          setOrderItems((currentItems) => {
            const merged = new Map(currentItems.map((i) => [i.id, i]));
            itemList.forEach((item) => {
              if (!merged.has(item.id)) merged.set(item.id, item);
            });
            return Array.from(merged.values());
          });
        }
      } catch (err) {
        console.error("Failed to fetch section data:", err);
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load store data."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchSectionData();
    return () => {
      cancelled = true;
    };
  }, [sectionKey, selectedStore?.id, storeLoading, refreshKey]);

  // ==========================================
  // FETCH PAYMENT CONNECTION
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchPaymentAccount = async () => {
      if (sectionKey !== "payments" || storeLoading || !selectedStore) {
        setPaymentAccount(null);
        setPaymentAccountError("");
        setPaymentAccountLoading(false);
        return;
      }

      setPaymentAccountLoading(true);
      setPaymentAccountError("");

      const { data, error: fetchError } = await supabase
        .from("store_payment_accounts")
        .select(
          "id, store_id, provider, account_id, connection_status, gcash_enabled, connected_at, created_at, updated_at"
        )
        .eq("store_id", selectedStore.id)
        .eq("provider", "paymongo")
        .maybeSingle();

      if (cancelled) return;

      if (fetchError) {
        console.error("Failed to load payment account:", fetchError);
        setPaymentAccountError(fetchError.message);
        setPaymentAccount(null);
      } else {
        setPaymentAccount((data as StorePaymentAccount | null) ?? null);
      }

      setPaymentAccountLoading(false);
    };

    void fetchPaymentAccount();
    return () => {
      cancelled = true;
    };
  }, [sectionKey, selectedStore?.id, storeLoading]);

  // ==========================================
  // REALTIME NEW ORDER SUBSCRIPTION
  // ==========================================

  useEffect(() => {
    if (storeLoading || !selectedStore || sectionKey !== "orders") return;

    const storeId = selectedStore.id;

    const channel = supabase
      .channel(`orders-${storeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `store_id=eq.${storeId}`,
        },
        (payload) => {
          const rawOrder = payload.new as Record<string, unknown>;

          const formattedOrder: OrderRecord = {
            id: String(rawOrder.id),
            store_id: String(rawOrder.store_id),
            order_number: Number(rawOrder.order_number),
            customer_name: String(rawOrder.customer_name ?? "Customer"),
            customer_phone: rawOrder.customer_phone
              ? String(rawOrder.customer_phone)
              : null,
            customer_email: rawOrder.customer_email
              ? String(rawOrder.customer_email)
              : null,
            delivery_method: rawOrder.delivery_method
              ? String(rawOrder.delivery_method)
              : null,
            delivery_address: rawOrder.delivery_address
              ? String(rawOrder.delivery_address)
              : null,
            payment_method: rawOrder.payment_method
              ? String(rawOrder.payment_method)
              : null,
            subtotal: Number(rawOrder.subtotal ?? 0),
            delivery_fee: Number(rawOrder.delivery_fee ?? 0),
            total: Number(rawOrder.total ?? 0),
            notes: rawOrder.notes ? String(rawOrder.notes) : null,
            status: String(rawOrder.status ?? "pending"),
            payment_status: String(rawOrder.payment_status ?? "unpaid"),
            is_read: false,
            created_at: String(rawOrder.created_at ?? new Date().toISOString()),
            updated_at: String(rawOrder.updated_at ?? new Date().toISOString()),
          };

          setOrders((currentOrders) => {
            if (currentOrders.some((o) => o.id === formattedOrder.id)) {
              return currentOrders;
            }
            return [formattedOrder, ...currentOrders].sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );
          });

          setNewOrderNotification(
            `New order #${formattedOrder.order_number} from ${formattedOrder.customer_name}`
          );

          void (async () => {
            const { data, error: itemError } = await supabase
              .from("order_items")
              .select("*")
              .eq("order_id", formattedOrder.id)
              .order("created_at", { ascending: true });

            if (itemError) {
              console.error("Failed to fetch new order items:", itemError);
              return;
            }

            const newItems: OrderItemRecord[] = (data || []).map((item) => ({
              ...item,
              quantity: Number(item.quantity),
              unit_price: Number(item.unit_price),
              subtotal: Number(item.subtotal),
            })) as OrderItemRecord[];

            setOrderItems((currentItems) => {
              const existingIds = new Set(currentItems.map((i) => i.id));
              return [
                ...currentItems,
                ...newItems.filter((i) => !existingIds.has(i.id)),
              ];
            });
          })();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [selectedStore?.id, sectionKey, storeLoading]);

  // ==========================================
  // EXCEL PRODUCT IMPORT HANDLERS
  // ==========================================

  const resetImportModalState = () => {
    setImportFileName("");
    setImportRows([]);
    setImportParseError("");
    setImportSubmitError("");
    if (importFileInputRef.current) {
      importFileInputRef.current.value = "";
    }
  };

  const openImportModal = () => {
    resetImportModalState();
    setShowImportModal(true);
  };

  const closeImportModal = () => {
    if (importingProducts) return;
    setShowImportModal(false);
    resetImportModalState();
  };

  const handleDownloadImportTemplate = () => {
    const sampleData = [
      {
        name: industryExample.productName,
        category: industryExample.categoryName,
        description: industryExample.description,
        price: industryExample.price,
        stock: "",
        status: "available",
        is_featured: "no",
        image_url: "",
        sort_order: 1,
        sizes: industryExample.options,
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    worksheet["!cols"] = [
      { wch: 26 },
      { wch: 20 },
      { wch: 45 },
      { wch: 10 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 28 },
      { wch: 10 },
      { wch: 34 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Products");
    XLSX.writeFile(workbook, "mineyu-products-template.xlsx");
  };

  const handleExportProducts = () => {
    if (products.length === 0) return;

    const exportData = products.map((product) => {
      const formattedSizes = product.sizes
        .map((s) => `${s.size_name}:${s.price}:${s.stock ?? ""}`)
        .join("|");

      return {
        name: product.name,
        category:
          product.categoryName === "Uncategorized" ? "" : product.categoryName,
        description: product.description ?? "",
        price: product.price,
        stock: product.stock ?? "",
        status: product.status,
        is_featured: product.is_featured ? "yes" : "no",
        image_url: getProductImage(product) ?? "",
        sort_order: product.sort_order,
        sizes: formattedSizes,
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    worksheet["!cols"] = [
      { wch: 26 },
      { wch: 20 },
      { wch: 45 },
      { wch: 10 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 28 },
      { wch: 10 },
      { wch: 34 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Products");

    const storeSlug = selectedStore?.slug || "store";
    XLSX.writeFile(workbook, `${storeSlug}-products.xlsx`);
  };

  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportParseError("");
    setImportSubmitError("");
    setImportFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName =
        workbook.SheetNames.find((n) => n.trim().toLowerCase() === "products") ||
        workbook.SheetNames[0];
      if (!sheetName) {
        throw new Error("The uploaded file has no sheets.");
      }

      const worksheet = workbook.Sheets[sheetName];
      const { rows } = extractSheetRowsByHeader(worksheet, ["name", "price"]);

      if (rows.length === 0) {
        throw new Error("No product rows found in the spreadsheet.");
      }

      const parsed: ParsedProductRow[] = rows.map(
        ({ rowNumber, normalized }, idx) => {
          const name = String(normalized.name ?? "").trim();
          const categoryName = String(normalized.category ?? "").trim();
          const description =
            String(normalized.description ?? "").trim() || null;
          const priceCell = String(normalized.price ?? "").trim();
          const cleanedPrice = priceCell.replace(/[₱,\s]/g, "");
          const rawPrice = Number(cleanedPrice);
          const stock = parseNullableNumber(normalized.stock);
          const rawStatus = String(normalized.status ?? "available")
            .trim()
            .toLowerCase();
          const status = VALID_PRODUCT_STATUSES.has(rawStatus)
            ? rawStatus
            : "available";
          const is_featured = parseBoolean(normalized.is_featured, false);
          const image_url = String(normalized.image_url ?? "").trim() || null;
          const sort_order = parseNullableNumber(normalized.sort_order) ?? idx;
          const sizes = parseSizes(normalized.sizes);

          const errors: string[] = [];
          if (!name) errors.push("Missing name");
          if (!cleanedPrice || !Number.isFinite(rawPrice) || rawPrice < 0) {
            errors.push("Invalid price");
          }

          return {
            rowNumber,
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
        }
      );

      setImportRows(parsed);
    } catch (err) {
      setImportRows([]);
      setImportParseError(
        err instanceof Error ? err.message : "Failed to read Excel file."
      );
    } finally {
      if (importFileInputRef.current) {
        importFileInputRef.current.value = "";
      }
    }
  };

  const validImportRows = importRows.filter((r) => !r.error);
  const invalidImportCount = importRows.length - validImportRows.length;

  const handleImportProducts = async () => {
    if (!selectedStore || validImportRows.length === 0) return;

    try {
      setImportingProducts(true);
      setImportSubmitError("");

      const categoryMap = new Map<string, string>();
      categories.forEach((cat) => {
        categoryMap.set(cat.name.trim().toLowerCase(), cat.id);
      });

      const missingCategoryNames = Array.from(
        new Set(
          validImportRows
            .map((r) => r.categoryName)
            .filter(
              (name) => name && !categoryMap.has(name.trim().toLowerCase())
            )
        )
      );

      if (missingCategoryNames.length > 0) {
        const newCategoriesPayload = missingCategoryNames.map(
          (name, index) => ({
            store_id: selectedStore.id,
            name,
            slug: createCategorySlug(name),
            sort_order: categories.length + index,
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

      const productsPayload = validImportRows.map((row) => ({
        store_id: selectedStore.id,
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

      if (insertedProducts && insertedProducts.length === validImportRows.length) {
        const sizesPayload: Array<{
          product_id: string;
          size_name: string;
          price: number;
          stock: number | null;
          is_available: boolean;
          sort_order: number;
        }> = [];

        validImportRows.forEach((row, index) => {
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

      setShowImportModal(false);
      resetImportModalState();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("Failed to import products:", err);
      setImportSubmitError(
        err instanceof Error ? err.message : "Failed to import products."
      );
    } finally {
      setImportingProducts(false);
    }
  };

  // ==========================================
  // EXCEL CATEGORY IMPORT HANDLERS
  // ==========================================

  const resetCategoryImportState = () => {
    setCatImportFileName("");
    setCatImportRows([]);
    setCatImportParseError("");
    setCatImportSubmitError("");
    if (catImportFileInputRef.current) {
      catImportFileInputRef.current.value = "";
    }
  };

  const openCategoryImportModal = () => {
    resetCategoryImportState();
    setShowCategoryImportModal(true);
  };

  const closeCategoryImportModal = () => {
    if (importingCategories) return;
    setShowCategoryImportModal(false);
    resetCategoryImportState();
  };

  const handleDownloadCategoryTemplate = () => {
    const sampleCategories = industryExample.categories.map(
      (category, index) => ({
        name: category.name,
        description: category.description,
        image_url: "",
        sort_order: index + 1,
        is_active: "yes",
      })
    );

    const worksheet = XLSX.utils.json_to_sheet(sampleCategories);
    worksheet["!cols"] = [
      { wch: 24 },
      { wch: 48 },
      { wch: 28 },
      { wch: 12 },
      { wch: 12 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Categories");
    XLSX.writeFile(workbook, "mineyu-categories-template.xlsx");
  };

  const handleCategoryImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCatImportParseError("");
    setCatImportSubmitError("");
    setCatImportFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName =
        workbook.SheetNames.find(
          (n) => n.trim().toLowerCase() === "categories"
        ) || workbook.SheetNames[0];
      if (!sheetName) {
        throw new Error("The uploaded file has no sheets.");
      }

      const worksheet = workbook.Sheets[sheetName];
      const { rows } = extractSheetRowsByHeader(worksheet, ["name"]);

      if (rows.length === 0) {
        throw new Error("No category rows found in the spreadsheet.");
      }

      const existingNames = new Set(
        categories.map((c) => c.name.trim().toLowerCase())
      );
      const seenInFile = new Set<string>();

      const parsed: ParsedCategoryRow[] = rows.map(
        ({ rowNumber, normalized }, idx) => {
          const name = String(normalized.name ?? "").trim();
          const lower = name.toLowerCase();
          const description =
            String(normalized.description ?? "").trim() || null;
          const image_url = String(normalized.image_url ?? "").trim() || null;
          const sort_order =
            parseNullableNumber(normalized.sort_order) ??
            categories.length + idx;
          const is_active = parseBoolean(normalized.is_active, true);

          let error: string | undefined;
          let isDuplicate = false;

          if (!name) {
            error = "Missing name";
          } else if (existingNames.has(lower) || seenInFile.has(lower)) {
            isDuplicate = true;
            error = "Duplicate (skip)";
          } else {
            seenInFile.add(lower);
          }

          return {
            rowNumber,
            name,
            description,
            image_url,
            sort_order,
            is_active,
            isDuplicate,
            error,
          };
        }
      );

      setCatImportRows(parsed);
    } catch (err) {
      setCatImportRows([]);
      setCatImportParseError(
        err instanceof Error ? err.message : "Failed to read Excel file."
      );
    } finally {
      if (catImportFileInputRef.current) {
        catImportFileInputRef.current.value = "";
      }
    }
  };

  const validCategoryRows = catImportRows.filter((r) => !r.error);
  const skippedCategoryCount = catImportRows.length - validCategoryRows.length;

  const handleImportCategories = async () => {
    if (!selectedStore || validCategoryRows.length === 0) return;

    try {
      setImportingCategories(true);
      setCatImportSubmitError("");

      const payload = validCategoryRows.map((row) => ({
        store_id: selectedStore.id,
        name: row.name,
        slug: createCategorySlug(row.name),
        description: row.description,
        image_url: row.image_url,
        sort_order: row.sort_order,
        is_active: row.is_active,
      }));

      const { error: insertError } = await supabase
        .from("categories")
        .insert(payload);

      if (insertError) throw insertError;

      setShowCategoryImportModal(false);
      resetCategoryImportState();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("Failed to import categories:", err);
      setCatImportSubmitError(
        err instanceof Error ? err.message : "Failed to import categories."
      );
    } finally {
      setImportingCategories(false);
    }
  };

  // ==========================================
  // ORDER ACTIONS
  // ==========================================

  const filteredOrders = orders.filter((order) => {
    const search = orderSearch.trim().toLowerCase();
    const matchesSearch =
      !search ||
      String(order.order_number).includes(search) ||
      order.customer_name.toLowerCase().includes(search) ||
      (order.customer_phone || "").toLowerCase().includes(search);

    const matchesStatus =
      orderStatusFilter === "all" || order.status === orderStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const updateOrderField = async (
    orderId: string,
    field: "status" | "payment_status",
    value: string
  ) => {
    if (!selectedStore) return;
    const currentOrder = orders.find((o) => o.id === orderId);
    if (!currentOrder) return;

    if (field === "status") {
      const allowed = orderStatusTransitions[currentOrder.status] || [];
      if (!allowed.includes(value)) {
        setError(
          `Cannot change order status from ${currentOrder.status} to ${value}.`
        );
        return;
      }
      if (
        value === "completed" &&
        currentOrder.delivery_method?.toLowerCase() !== "pickup" &&
        currentOrder.status !== "delivering"
      ) {
        setError("Delivery orders must be marked as delivering first.");
        return;
      }
    }

    if (field === "payment_status" && !["unpaid", "paid"].includes(value)) {
      setError("Invalid payment status.");
      return;
    }

    try {
      setUpdatingOrder(orderId);
      setError("");

      const { error: updateError } = await supabase
        .from("orders")
        .update({ [field]: value })
        .eq("id", orderId)
        .eq("store_id", selectedStore.id);

      if (updateError) throw updateError;

      setOrders((current) =>
        current.map((o) => (o.id === orderId ? { ...o, [field]: value } : o))
      );
    } catch (err) {
      console.error("Failed to update order:", err);
      setError(err instanceof Error ? err.message : "Unable to update order.");
    } finally {
      setUpdatingOrder(null);
    }
  };

  const markOrderAsRead = async (orderId: string) => {
    if (!selectedStore) return;
    const order = orders.find((item) => item.id === orderId);
    if (!order || order.is_read) return;

    setOrders((current) =>
      current.map((item) =>
        item.id === orderId ? { ...item, is_read: true } : item
      )
    );

    try {
      const { error: updateError } = await supabase
        .from("orders")
        .update({ is_read: true })
        .eq("id", orderId)
        .eq("store_id", selectedStore.id);

      if (updateError) throw updateError;
    } catch (err) {
      console.error("Failed to mark order as read:", err);
      setOrders((current) =>
        current.map((item) =>
          item.id === orderId ? { ...item, is_read: false } : item
        )
      );
    }
  };

  const handleDeleteProduct = async () => {
    if (!selectedStore || !productToDelete) return;
    const product = productToDelete;

    try {
      setDeletingProductId(product.id);
      setDeleteError("");

      const { data, error: deleteProductError } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id)
        .eq("store_id", selectedStore.id)
        .select("id");

      if (deleteProductError) throw deleteProductError;
      if (!data || data.length === 0) {
        throw new Error(
          "Product was not deleted. Check your permissions or whether it still exists."
        );
      }

      setProducts((current) => current.filter((item) => item.id !== product.id));
      setProductToDelete(null);
    } catch (err) {
      console.error("Failed to delete product:", err);
      setDeleteError(
        err instanceof Error ? err.message : "Unable to delete product."
      );
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleDeleteCategory = async () => {
    if (!selectedStore || !categoryToDelete) return;
    const category = categoryToDelete;

    try {
      setDeletingCategoryId(category.id);
      setDeleteCategoryError("");

      const { count, error: countError } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("store_id", selectedStore.id)
        .eq("category_id", category.id);

      if (countError) throw countError;
      if ((count ?? 0) > 0) {
        throw new Error(
          `This category has ${count} product(s) assigned to it. Move or remove those products before deleting.`
        );
      }

      const { data, error: deleteErr } = await supabase
        .from("categories")
        .delete()
        .eq("id", category.id)
        .eq("store_id", selectedStore.id)
        .select("id");

      if (deleteErr) throw deleteErr;
      if (!data || data.length === 0) {
        throw new Error(
          "Category was not deleted. Check your permissions or whether it still exists."
        );
      }

      setCategories((current) =>
        current.filter((item) => item.id !== category.id)
      );
      setCategoryToDelete(null);
    } catch (err) {
      console.error("Failed to delete category:", err);
      setDeleteCategoryError(
        err instanceof Error ? err.message : "Unable to delete category."
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  // ==========================================
  // ANALYTICS TELEMETRY
  // ==========================================

  const analyticsMetrics = useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      analyticsRange === "all"
        ? 0
        : now - RANGE_DAYS[analyticsRange] * 24 * 60 * 60 * 1000;
    const prevCutoffMs =
      analyticsRange === "all"
        ? 0
        : cutoffMs - RANGE_DAYS[analyticsRange] * 24 * 60 * 60 * 1000;

    const currentOrders = orders.filter((o) =>
      analyticsRange === "all"
        ? true
        : new Date(o.created_at).getTime() >= cutoffMs
    );
    const previousOrders =
      analyticsRange === "all"
        ? []
        : orders.filter((o) => {
            const t = new Date(o.created_at).getTime();
            return t >= prevCutoffMs && t < cutoffMs;
          });

    const validCurrent = currentOrders.filter((o) => o.status !== "cancelled");
    const validPrevious = previousOrders.filter(
      (o) => o.status !== "cancelled"
    );

    const paidCurrent = currentOrders.filter((o) => o.payment_status === "paid");
    const paidPrevious = previousOrders.filter(
      (o) => o.payment_status === "paid"
    );

    const grossRevenue = paidCurrent.reduce((sum, o) => sum + o.total, 0);
    const prevRevenue = paidPrevious.reduce((sum, o) => sum + o.total, 0);

    const orderCount = validCurrent.length;
    const prevOrderCount = validPrevious.length;

    const aov = orderCount > 0 ? grossRevenue / orderCount : 0;
    const prevAov = prevOrderCount > 0 ? prevRevenue / prevOrderCount : 0;

    const completedCount = currentOrders.filter(
      (o) => o.status === "completed"
    ).length;
    const fulfillmentRate =
      currentOrders.length > 0
        ? (completedCount / currentOrders.length) * 100
        : 0;

    const customerKeys = new Set(
      currentOrders.map(
        (o) => o.customer_email?.toLowerCase() || o.customer_name.toLowerCase()
      )
    );
    const prevCustomerKeys = new Set(
      previousOrders.map(
        (o) => o.customer_email?.toLowerCase() || o.customer_name.toLowerCase()
      )
    );

    const delta = (curr: number, prev: number) => {
      if (analyticsRange === "all") return null;
      if (prev === 0) return curr > 0 ? 100 : 0;
      return ((curr - prev) / prev) * 100;
    };

    const bucketCount =
      analyticsRange === "7d"
        ? 7
        : analyticsRange === "30d"
          ? 14
          : analyticsRange === "90d"
            ? 15
            : 12;
    const sortedAsc = [...currentOrders].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    const minTime =
      analyticsRange === "all" && sortedAsc.length > 0
        ? new Date(sortedAsc[0].created_at).getTime()
        : cutoffMs;
    const span = Math.max(now - minTime, 24 * 60 * 60 * 1000);
    const step = span / bucketCount;

    const series = Array.from({ length: bucketCount }, (_, i) => {
      const start = minTime + i * step;
      const end = i === bucketCount - 1 ? now + 1000 : start + step;
      const bucketOrders = currentOrders.filter((o) => {
        const t = new Date(o.created_at).getTime();
        return t >= start && t < end;
      });
      const revenue = bucketOrders
        .filter((o) => o.payment_status === "paid")
        .reduce((s, o) => s + o.total, 0);
      const count = bucketOrders.filter((o) => o.status !== "cancelled").length;

      const label = new Intl.DateTimeFormat("en-PH", {
        month: "short",
        day: "numeric",
      }).format(new Date(end - 1));

      return { label, revenue, orders: count };
    });

    const paymentMap = new Map<string, { amount: number; count: number }>();
    paidCurrent.forEach((o) => {
      const key = (o.payment_method || "other").toLowerCase();
      const prev = paymentMap.get(key) || { amount: 0, count: 0 };
      paymentMap.set(key, {
        amount: prev.amount + o.total,
        count: prev.count + 1,
      });
    });

    const deliveryCount = validCurrent.filter(
      (o) => (o.delivery_method || "").toLowerCase() === "delivery"
    ).length;
    const pickupCount = validCurrent.length - deliveryCount;

    const currentOrderIds = new Set(validCurrent.map((o) => o.id));
    const productMap = new Map<
      string,
      { name: string; qty: number; revenue: number }
    >();
    orderItems.forEach((item) => {
      if (!currentOrderIds.has(item.order_id)) return;
      const key = `${item.product_name}__${item.size_name || ""}`;
      const prev = productMap.get(key) || {
        name: item.size_name
          ? `${item.product_name} (${item.size_name})`
          : item.product_name,
        qty: 0,
        revenue: 0,
      };
      productMap.set(key, {
        ...prev,
        qty: prev.qty + item.quantity,
        revenue: prev.revenue + item.subtotal,
      });
    });

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const statusBreakdown = [
      "pending",
      "confirmed",
      "preparing",
      "ready",
      "delivering",
      "completed",
      "cancelled",
    ].map((status) => ({
      status,
      count: currentOrders.filter((o) => o.status === status).length,
    }));

    return {
      grossRevenue,
      revenueDelta: delta(grossRevenue, prevRevenue),
      orderCount,
      orderDelta: delta(orderCount, prevOrderCount),
      aov,
      aovDelta: delta(aov, prevAov),
      fulfillmentRate,
      customerCount: customerKeys.size,
      customerDelta: delta(customerKeys.size, prevCustomerKeys.size),
      series,
      paymentBreakdown: Array.from(paymentMap.entries()).sort(
        (a, b) => b[1].amount - a[1].amount
      ),
      deliveryCount,
      pickupCount,
      topProducts,
      statusBreakdown,
    };
  }, [orders, orderItems, analyticsRange]);

  if (!section) {
    return (
      <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center font-sans sm:p-10">
        <p className="text-sm font-medium text-slate-600">Section not found.</p>
      </div>
    );
  }

  const Icon = section.icon;
  const requiresSelectedStore = sectionKey !== "store";

  // ==========================================
  // SUB-VIEWS
  // ==========================================

  const renderLoading = () => (
    <div className="flex flex-col items-center justify-center py-16 sm:py-20">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
        <RefreshCw size={20} className="animate-spin" />
      </div>
      <p className="text-sm font-medium text-slate-500">
        Loading {section.title.toLowerCase()}...
      </p>
    </div>
  );

  const renderError = () => (
    <div className="rounded-2xl border border-rose-200/80 bg-rose-50/60 px-4 py-10 text-center sm:px-6 sm:py-12">
      <AlertCircle className="mx-auto mb-3 h-7 w-7 text-rose-500" />
      <p className="text-sm font-medium text-rose-700">{error}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        <RefreshCw size={15} />
        Reload
      </button>
    </div>
  );

  const renderDeltaBadge = (val: number | null) => {
    if (val === null) return null;
    const positive = val >= 0;
    const BadgeIcon = positive ? TrendingUp : TrendingDown;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
          positive
            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
            : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20"
        }`}
      >
        <BadgeIcon size={12} />
        {positive ? "+" : ""}
        {val.toFixed(1)}%
      </span>
    );
  };

  const renderAnalytics = () => {
    if (loading || storeLoading) return renderLoading();
    if (error) return renderError();

    const chartW = 720;
    const chartH = 240;
    const padX = 28;
    const padY = 24;
    const maxRev = Math.max(
      ...analyticsMetrics.series.map((d) => d.revenue),
      1
    );

    const points = analyticsMetrics.series.map((d, idx) => {
      const x =
        padX +
        (idx / Math.max(analyticsMetrics.series.length - 1, 1)) *
          (chartW - padX * 2);
      const y =
        chartH - padY - (d.revenue / maxRev) * (chartH - padY * 2);
      return { x, y, ...d };
    });

    const linePath = points
      .map(
        (p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
      )
      .join(" ");

    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
            chartH - padY
          ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(chartH - padY).toFixed(1)} Z`
        : "";

    const activePoint =
      hoveredBucketIdx !== null
        ? points[hoveredBucketIdx]
        : points[points.length - 1];

    const maxProductRev = Math.max(
      ...analyticsMetrics.topProducts.map((p) => p.revenue),
      1
    );

    return (
      <div className="space-y-5 sm:space-y-6">
        {/* Range & Sync Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:rounded-3xl sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
              <Sparkles size={17} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                Performance Intelligence
              </p>
              <p className="text-xs text-slate-500">
                Paid revenue, order velocity, and catalog mix for{" "}
                <span className="font-semibold text-slate-700">
                  {selectedStore?.name}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(
                [
                  { key: "7d", label: "7D" },
                  { key: "30d", label: "30D" },
                  { key: "90d", label: "90D" },
                  { key: "all", label: "All" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setAnalyticsRange(tab.key)}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    analyticsRange === tab.key
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.key === "30d" && <Calendar size={12} />}
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw size={13} />
              Sync
            </button>
          </div>
        </div>

        {/* KPI Bento */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-950 via-slate-900 to-orange-950 p-5 text-white shadow-xs sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">
                Paid Revenue
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400">
                <Wallet size={16} />
              </span>
            </div>
            <p className="font-display mt-3 text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">
              {formatCompactPrice(analyticsMetrics.grossRevenue)}
            </p>
            <div className="mt-3 flex items-center justify-between">
              {renderDeltaBadge(analyticsMetrics.revenueDelta)}
              <span className="text-[11px] text-slate-400">vs prior period</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Active Orders
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <ShoppingBag size={16} />
              </span>
            </div>
            <p className="font-display mt-3 text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
              {analyticsMetrics.orderCount}
            </p>
            <div className="mt-3 flex items-center justify-between">
              {renderDeltaBadge(analyticsMetrics.orderDelta)}
              <span className="text-[11px] text-slate-400">excl. cancelled</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Avg. Order Value
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ArrowUpRight size={16} />
              </span>
            </div>
            <p className="font-display mt-3 text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
              {formatPrice(analyticsMetrics.aov)}
            </p>
            <div className="mt-3 flex items-center justify-between">
              {renderDeltaBadge(analyticsMetrics.aovDelta)}
              <span className="text-[11px] text-slate-400">per order</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Customers & Completion
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Users size={16} />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <p className="font-display text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                {analyticsMetrics.customerCount}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
                <Percent size={11} />
                {analyticsMetrics.fulfillmentRate.toFixed(0)}% done
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              {renderDeltaBadge(analyticsMetrics.customerDelta)}
              <span className="text-[11px] text-slate-400">unique buyers</span>
            </div>
          </div>
        </div>

        {/* Trajectory + Mix */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl sm:p-6 xl:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Revenue Trajectory
                </h2>
                <p className="text-xs text-slate-500">
                  Hover across checkpoints to inspect period revenue & volume
                </p>
              </div>

              {activePoint && (
                <div className="rounded-2xl border border-orange-200/80 bg-orange-50/70 px-3.5 py-2 text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-orange-700">
                    {activePoint.label}
                  </p>
                  <p className="font-display text-sm font-bold tabular-nums text-slate-900">
                    {formatPrice(activePoint.revenue)}{" "}
                    <span className="font-sans text-xs font-medium text-slate-500">
                      · {activePoint.orders} orders
                    </span>
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-56 w-full min-w-[480px] overflow-visible"
                onMouseLeave={() => setHoveredBucketIdx(null)}
              >
                <defs>
                  <linearGradient
                    id="mineyuRevArea"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#f97316" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {[0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = chartH - padY - ratio * (chartH - padY * 2);
                  return (
                    <line
                      key={ratio}
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                  );
                })}

                {areaPath && <path d={areaPath} fill="url(#mineyuRevArea)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="2.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {points.map((p, idx) => {
                  const isHovered = hoveredBucketIdx === idx;
                  return (
                    <g
                      key={p.label + idx}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredBucketIdx(idx)}
                    >
                      <rect
                        x={p.x - (chartW - padX * 2) / points.length / 2}
                        y={0}
                        width={Math.max((chartW - padX * 2) / points.length, 16)}
                        height={chartH}
                        fill="transparent"
                      />
                      {isHovered && (
                        <line
                          x1={p.x}
                          x2={p.x}
                          y1={padY}
                          y2={chartH - padY}
                          stroke="#f97316"
                          strokeDasharray="3 3"
                          strokeWidth="1.25"
                        />
                      )}
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isHovered ? 6 : 3.5}
                        fill={isHovered ? "#ea580c" : "#ffffff"}
                        stroke="#ea580c"
                        strokeWidth="2.25"
                      />
                      <text
                        x={p.x}
                        y={chartH - 4}
                        textAnchor="middle"
                        className="fill-slate-400 text-[10px] font-medium"
                      >
                        {p.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="flex flex-col gap-5 xl:col-span-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Fulfillment Mix
              </h3>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                    <Truck size={14} className="text-orange-500" />
                    Delivery
                  </span>
                  <span className="font-bold tabular-nums text-slate-900">
                    {analyticsMetrics.deliveryCount}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-all"
                    style={{
                      width: `${
                        analyticsMetrics.orderCount > 0
                          ? (analyticsMetrics.deliveryCount /
                              analyticsMetrics.orderCount) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                    <Store size={14} className="text-slate-700" />
                    Pickup
                  </span>
                  <span className="font-bold tabular-nums text-slate-900">
                    {analyticsMetrics.pickupCount}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-800 transition-all"
                    style={{
                      width: `${
                        analyticsMetrics.orderCount > 0
                          ? (analyticsMetrics.pickupCount /
                              analyticsMetrics.orderCount) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex-1 rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl">
              <div className="flex items-center gap-2">
                <CreditCard size={15} className="text-sky-600" />
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Payment Channels
                </h3>
              </div>

              {analyticsMetrics.paymentBreakdown.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  No paid transactions in this range.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {analyticsMetrics.paymentBreakdown.map(([method, data]) => (
                    <div
                      key={method}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-800">
                          {method.replaceAll("_", " ")}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {data.count} paid orders
                        </p>
                      </div>
                      <p className="font-display text-sm font-bold tabular-nums text-slate-900">
                        {formatCompactPrice(data.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl sm:p-6 lg:col-span-7">
            <h3 className="font-display text-base font-bold text-slate-900">
              Top Revenue Products
            </h3>
            <p className="text-xs text-slate-500">
              Ranked by gross line-item revenue in active orders
            </p>

            {analyticsMetrics.topProducts.length === 0 ? (
              <p className="mt-6 text-sm text-slate-400">
                No line-item sales recorded yet.
              </p>
            ) : (
              <div className="mt-5 space-y-3.5">
                {analyticsMetrics.topProducts.map((prod, i) => (
                  <div key={prod.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-semibold text-slate-800">
                        <span className="mr-2 font-mono text-slate-400">
                          0{i + 1}
                        </span>
                        {prod.name}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-slate-900">
                        {formatCompactPrice(prod.revenue)}{" "}
                        <span className="font-normal text-slate-400">
                          ({prod.qty} sold)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
                        style={{
                          width: `${(prod.revenue / maxProductRev) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:rounded-3xl sm:p-6 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-slate-900">
              Order Pipeline
            </h3>
            <p className="text-xs text-slate-500">
              Current distribution across fulfillment stages
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {analyticsMetrics.statusBreakdown.map((row) => (
                <div
                  key={row.status}
                  className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <span className="text-xs font-semibold capitalize text-slate-600">
                    {row.status}
                  </span>
                  <span className="font-display text-sm font-bold tabular-nums text-slate-900">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderStoreCollection = () => {
    if (storeLoading) return renderLoading();

    if (storeCollection.length === 0) {
      return (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-8 text-center sm:p-12">
          <Store size={32} className="mx-auto mb-3 text-orange-500" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            No stores yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-500">
            Create a store to start managing your catalog and orders.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4 sm:space-y-5">
        <p className="text-sm text-slate-500">
          <span className="font-display font-semibold tabular-nums text-slate-900">
            {storeCollection.length}
          </span>{" "}
          {storeCollection.length === 1 ? "store" : "stores"} in your account
        </p>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          {storeCollection.map((store) => {
            const isSelected = selectedStore?.id === store.id;
            const logoSrc = store.logo || store.logo || null;

            return (
              <article
                key={store.id}
                className={`flex flex-col rounded-2xl border bg-white p-4 transition sm:p-5 ${
                  isSelected
                    ? "border-orange-300 ring-2 ring-orange-500/15"
                    : "border-slate-200/80 hover:border-slate-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {logoSrc ? (
                      <img
                        src={logoSrc}
                        alt={store.name}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-slate-200/80 sm:h-12 sm:w-12"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-inset ring-orange-500/15 sm:h-12 sm:w-12">
                        <Store size={20} />
                      </div>
                    )}

                    <div className="min-w-0">
                      <h2 className="font-display truncate text-base font-bold text-slate-900">
                        {store.name}
                      </h2>
                      <p className="truncate text-xs text-slate-500">
                        /t/{store.slug}
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700">
                      Active
                    </span>
                  )}
                </div>

                {store.industry && (
                  <div className="mt-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                      {store.industry.replaceAll("_", " ")}
                    </span>
                  </div>
                )}

                <div className="mt-auto flex gap-2 border-t border-slate-100 pt-4">
                  <Link
                    to="/dashboard/store/settings"
                    onClick={() => handleSelectStore(store)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Settings size={14} />
                    Store Settings
                  </Link>

                  <Link
                    to={`/t/${encodeURIComponent(store.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <ExternalLink size={14} />
                    Visit
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  };

  const renderProducts = () => {
    if (loading || storeLoading) return renderLoading();
    if (error) return renderError();

    if (products.length === 0) {
      return (
        <div className="py-12 text-center sm:py-16">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500 ring-1 ring-inset ring-orange-500/15">
            <Package size={26} />
          </div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            No products yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-500">
            Start adding products to {selectedStore?.name} or import them from
            Excel.
          </p>
        </div>
      );
    }

    const search = productSearch.trim().toLowerCase();
    const filteredProducts = products.filter((product) => {
      if (!search) return true;
      return (
        product.name.toLowerCase().includes(search) ||
        product.categoryName.toLowerCase().includes(search) ||
        (product.description || "").toLowerCase().includes(search)
      );
    });

    return (
      <div className="space-y-4 sm:space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products, category..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
            />
            {productSearch && (
              <button
                type="button"
                onClick={() => setProductSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 sm:text-sm">
            Showing{" "}
            <span className="font-display font-semibold tabular-nums text-slate-900">
              {filteredProducts.length}
            </span>{" "}
            {filteredProducts.length === products.length
              ? filteredProducts.length === 1
                ? "product"
                : "products"
              : `of ${products.length} products`}{" "}
            in{" "}
            <span className="font-semibold text-slate-800">
              {selectedStore?.name}
            </span>
          </p>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 py-12 text-center">
            <Search className="mx-auto mb-3 h-7 w-7 text-slate-300" />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              No matching products
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Try a different keyword or clear your search.
            </p>
            <button
              type="button"
              onClick={() => setProductSearch("")}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const image = getProductImage(product);
              const startingPrice =
                product.sizes.length > 0
                  ? Math.min(...product.sizes.map((s) => Number(s.price)))
                  : Number(product.price);

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition hover:border-slate-300 hover:shadow-md"
                >
                  <div className="relative h-40 bg-slate-100 sm:h-48">
                    {image ? (
                      <img
                        src={image}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <Package size={38} />
                      </div>
                    )}

                    <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      {product.is_featured ? (
                        <span className="rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                          Featured
                        </span>
                      ) : (
                        <span />
                      )}

                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs ${
                          product.status === "available"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                            : product.status === "soldout"
                              ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20"
                              : "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20"
                        }`}
                      >
                        {product.status === "soldout"
                          ? "Sold out"
                          : product.status === "available"
                            ? "Available"
                            : product.status}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-600">
                      {product.categoryName}
                    </span>

                    <h3 className="font-display mt-1 text-base font-bold text-slate-900">
                      {product.name}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {product.description || "No description available."}
                    </p>

                    <p className="font-display mt-3.5 text-lg font-bold tracking-tight tabular-nums text-slate-900">
                      {product.sizes.length > 0
                        ? `From ${formatPrice(startingPrice)}`
                        : formatPrice(Number(product.price))}
                    </p>

                    {product.sizes.length > 0 && (
                      <div className="mt-3.5 border-t border-slate-100 pt-3">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {industryExample.optionLabel}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {product.sizes.map((size) => (
                            <span
                              key={size.id}
                              className={`rounded-lg px-2 py-1 text-[11px] font-medium tabular-nums ${
                                size.is_available
                                  ? "bg-slate-100 text-slate-700"
                                  : "bg-rose-50 text-rose-400 line-through"
                              }`}
                            >
                              {size.size_name} ·{" "}
                              {formatPrice(Number(size.price))}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-auto grid grid-cols-2 gap-2 border-t border-slate-100 pt-3.5">
                      <Link
                        to={`/dashboard/products/${product.id}/edit?storeId=${encodeURIComponent(
                          selectedStore!.id
                        )}`}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50/50 hover:text-orange-600"
                      >
                        <Pencil size={14} />
                        Edit
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError("");
                          setProductToDelete(product);
                        }}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderCategories = () => {
    if (loading || storeLoading) return renderLoading();
    if (error) return renderError();

    if (categories.length === 0) {
      return (
        <div className="py-12 text-center sm:py-16">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500 ring-1 ring-inset ring-orange-500/15">
            <Tags size={26} />
          </div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            No categories yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-500">
            Create categories for {selectedStore?.name} or import them from
            Excel.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4 sm:space-y-5">
        <p className="text-xs text-slate-500 sm:text-sm">
          <span className="font-display font-semibold tabular-nums text-slate-900">
            {categories.length}
          </span>{" "}
          categories in{" "}
          <span className="font-semibold text-slate-800">
            {selectedStore?.name}
          </span>
        </p>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          {categories.map((category) => (
            <div
              key={category.id}
              className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-slate-300 hover:shadow-xs"
            >
              <div className="flex items-center gap-3.5">
                {category.image_url ? (
                  <img
                    src={category.image_url}
                    alt={category.name}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-200/80 sm:h-14 sm:w-14"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-500 sm:h-14 sm:w-14">
                    <Tags size={20} />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display truncate text-sm font-bold text-slate-900">
                      {category.name}
                    </h3>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        category.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {category.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {category.description && (
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                      {category.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`/dashboard/categories/${category.id}/edit?storeId=${encodeURIComponent(
                    selectedStore!.id
                  )}`}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50/50 hover:text-orange-600"
                >
                  <Pencil size={14} />
                  Edit
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setDeleteCategoryError("");
                    setCategoryToDelete(category);
                  }}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderOrders = () => {
    if (loading || storeLoading) return renderLoading();
    if (error) return renderError();

    const pendingCount = orders.filter((o) => o.status === "pending").length;
    const unreadCount = orders.filter((o) => !o.is_read).length;
    const totalRevenue = orders
      .filter((o) => o.payment_status === "paid")
      .reduce((sum, o) => sum + o.total, 0);

    return (
      <div className="space-y-5 sm:space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5 sm:p-4">
            <p className="text-xs font-medium text-slate-500">Total Orders</p>
            <p className="font-display mt-1 text-xl font-bold tabular-nums text-slate-900 sm:mt-1.5 sm:text-2xl">
              {orders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-3.5 sm:p-4">
            <p className="text-xs font-medium text-amber-800">Pending</p>
            <p className="font-display mt-1 text-xl font-bold tabular-nums text-slate-900 sm:mt-1.5 sm:text-2xl">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200/70 bg-sky-50/60 p-3.5 sm:p-4">
            <p className="text-xs font-medium text-sky-800">Unread</p>
            <p className="font-display mt-1 text-xl font-bold tabular-nums text-slate-900 sm:mt-1.5 sm:text-2xl">
              {unreadCount}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-3.5 sm:p-4">
            <p className="text-xs font-medium text-emerald-800">Paid Revenue</p>
            <p className="font-display mt-1 truncate text-lg font-bold tabular-nums text-slate-900 sm:mt-1.5 sm:text-2xl">
              {formatPrice(totalRevenue)}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Search order #, customer, or phone..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
          />

          <select
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 sm:w-48"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready">Ready</option>
            <option value="delivering">Delivering</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="py-12 text-center sm:py-16">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
              <ShoppingCart size={26} />
            </div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              {orders.length === 0 ? "No orders yet" : "No matching orders"}
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              {orders.length === 0
                ? "Customer orders will appear here."
                : "Try adjusting your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const items = orderItems.filter((i) => i.order_id === order.id);
              const isExpanded = expandedOrder === order.id;
              const isUpdating = updatingOrder === order.id;

              return (
                <div
                  key={order.id}
                  className={`overflow-hidden rounded-2xl border transition ${
                    !order.is_read
                      ? "border-sky-200 bg-sky-50/30"
                      : "border-slate-200/80 bg-white"
                  }`}
                >
                  <div className="flex flex-col gap-3.5 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <h3 className="font-display text-sm font-bold tabular-nums text-slate-900 sm:text-base">
                          Order #{order.order_number}
                        </h3>

                        {!order.is_read && (
                          <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                            NEW
                          </span>
                        )}

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${getStatusStyle(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            order.payment_status === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {order.payment_status}
                        </span>
                      </div>

                      <p className="mt-2 truncate text-sm font-semibold text-slate-800">
                        {order.customer_name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {order.customer_phone || "No phone"} ·{" "}
                        {formatDate(order.created_at)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:justify-end lg:border-t-0 lg:pt-0">
                      <div className="sm:text-right">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Total
                        </p>
                        <p className="font-display text-base font-bold tabular-nums text-slate-900 sm:text-lg">
                          {formatPrice(order.total)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const willExpand = !isExpanded;
                          setExpandedOrder(willExpand ? order.id : null);
                          if (willExpand) void markOrderAsRead(order.id);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        {isExpanded ? (
                          <>
                            Hide <ChevronUp size={15} />
                          </>
                        ) : (
                          <>
                            Details <ChevronDown size={15} />
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="space-y-4 border-t border-slate-200/70 bg-slate-50/70 p-4 sm:space-y-5 sm:p-5">
                      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 md:gap-4">
                        <div className="rounded-xl border border-slate-200/70 bg-white p-4">
                          <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Customer
                          </h4>
                          <p className="text-sm font-semibold text-slate-900">
                            {order.customer_name}
                          </p>
                          <div className="mt-2 space-y-1 text-xs text-slate-600">
                            <p className="flex items-center gap-1.5">
                              <Phone
                                size={13}
                                className="shrink-0 text-slate-400"
                              />
                              {order.customer_phone || "No phone provided"}
                            </p>
                            {order.customer_email && (
                              <p className="flex items-center gap-1.5 break-all">
                                <Mail
                                  size={13}
                                  className="shrink-0 text-slate-400"
                                />
                                {order.customer_email}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200/70 bg-white p-4">
                          <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Fulfillment
                          </h4>
                          <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                            {order.delivery_method || "Not specified"}
                          </span>
                          <p className="mt-2 flex items-start gap-1.5 break-words text-xs text-slate-600">
                            <MapPin
                              size={13}
                              className="mt-0.5 shrink-0 text-slate-400"
                            />
                            {order.delivery_address || "Pickup / No address"}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/70 bg-white p-4">
                        <h4 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Ordered Items
                        </h4>

                        {items.length === 0 ? (
                          <p className="text-sm text-slate-400">
                            No order items found.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {items.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-slate-900">
                                    {item.quantity}× {item.product_name}
                                  </p>
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    {item.size_name
                                      ? `${item.size_name} · `
                                      : ""}
                                    {formatPrice(item.unit_price)} each
                                  </p>
                                  {item.item_note && (
                                    <p className="mt-1 text-xs font-medium text-orange-600">
                                      Note: {item.item_note}
                                    </p>
                                  )}
                                </div>
                                <p className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                                  {formatPrice(item.subtotal)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-4 space-y-1.5 border-t border-dashed border-slate-200 pt-3 text-sm">
                          <div className="flex justify-between text-slate-500">
                            <span>Subtotal</span>
                            <span className="tabular-nums text-slate-800">
                              {formatPrice(order.subtotal)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-500">
                            <span>Delivery fee</span>
                            <span className="tabular-nums text-slate-800">
                              {formatPrice(order.delivery_fee)}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                            <span>Total</span>
                            <span className="tabular-nums">
                              {formatPrice(order.total)}
                            </span>
                          </div>
                          <p className="pt-1 text-xs text-slate-500">
                            Payment:{" "}
                            <span className="font-semibold uppercase text-slate-700">
                              {order.payment_method || "—"}
                            </span>
                          </p>
                          {order.notes && (
                            <p className="break-words text-xs text-slate-600">
                              Customer note: {order.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                        <div>
                          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Order status
                          </label>
                          <select
                            value={order.status}
                            disabled={
                              isUpdating ||
                              (orderStatusTransitions[order.status] || [])
                                .length === 0
                            }
                            onChange={(e) =>
                              void updateOrderField(
                                order.id,
                                "status",
                                e.target.value
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-orange-500 disabled:opacity-50"
                          >
                            <option value={order.status}>
                              {order.status.charAt(0).toUpperCase() +
                                order.status.slice(1)}{" "}
                              (Current)
                            </option>
                            {(orderStatusTransitions[order.status] || [])
                              .filter(
                                (s) =>
                                  !(
                                    s === "delivering" &&
                                    order.delivery_method?.toLowerCase() ===
                                      "pickup"
                                  )
                              )
                              .map((status) => (
                                <option key={status} value={status}>
                                  {status.charAt(0).toUpperCase() +
                                    status.slice(1)}
                                </option>
                              ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Payment status
                          </label>
                          <select
                            value={order.payment_status}
                            disabled={isUpdating}
                            onChange={(e) =>
                              void updateOrderField(
                                order.id,
                                "payment_status",
                                e.target.value
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-orange-500 disabled:opacity-50"
                          >
                            <option value="unpaid">Unpaid</option>
                            <option value="paid">Paid</option>
                          </select>
                        </div>
                      </div>

                      {isUpdating && (
                        <p className="text-xs font-medium text-orange-600">
                          Saving order changes...
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // MAIN RENDER
  // ==========================================

  return (
    <div className="space-y-4 pb-24 font-sans sm:space-y-6 md:pb-6">
      {/* Uniform Section Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:rounded-3xl sm:p-6">
        <Link
          to={sectionKey === "store-settings" ? "/dashboard/store" : "/dashboard"}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-orange-600 sm:mb-4"
        >
          <ArrowLeft size={14} />
          {sectionKey === "store-settings"
            ? "Back to stores"
            : "Back to overview"}
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-inset ring-orange-500/15 sm:h-12 sm:w-12">
              <Icon size={21} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {section.title}
                </h1>
                {selectedStore && sectionKey !== "store" && (
                  <span className="max-w-full truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 sm:text-xs">
                    {selectedStore.name}
                  </span>
                )}
                {selectedStore?.industry && sectionKey !== "store" && (
                  <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium capitalize text-orange-700 sm:text-xs">
                    {selectedStore.industry.replaceAll("_", " ")}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {section.description}
              </p>
            </div>
          </div>

          {sectionKey === "store-settings" && selectedStore && (
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <Link
                to={`/t/${encodeURIComponent(selectedStore.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-600 sm:w-auto"
              >
                <ExternalLink size={16} />
                Visit My Store
              </Link>
            </div>
          )}

          {sectionKey === "products" && selectedStore && (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
              <button
                type="button"
                onClick={handleExportProducts}
                disabled={products.length === 0}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
              >
                <Download size={16} />
                Export
              </button>

              <button
                type="button"
                onClick={openImportModal}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-orange-300 hover:bg-orange-50/50 hover:text-orange-600 sm:px-4 sm:text-sm"
              >
                <FileSpreadsheet size={16} />
                Import
              </button>

              <Link
                to={`/dashboard/products/new?storeId=${encodeURIComponent(
                  selectedStore.id
                )}`}
                className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-600 sm:col-span-1"
              >
                <Plus size={17} />
                Add Product
              </Link>
            </div>
          )}

          {sectionKey === "categories" && selectedStore && (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
              <button
                type="button"
                onClick={openCategoryImportModal}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-orange-300 hover:bg-orange-50/50 hover:text-orange-600 sm:px-4 sm:text-sm"
              >
                <FileSpreadsheet size={16} />
                Import Excel
              </button>

              <Link
                to={`/dashboard/categories/new?storeId=${encodeURIComponent(
                  selectedStore.id
                )}`}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-orange-600 sm:px-4 sm:text-sm"
              >
                <Plus size={17} />
                Add Category
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Realtime Order Banner */}
      {sectionKey === "orders" && newOrderNotification && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-emerald-900 shadow-xs"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Bell size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold">New order received</p>
              <p className="truncate text-xs text-emerald-700">
                {newOrderNotification}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNewOrderNotification(null)}
            className="rounded-lg p-1.5 text-emerald-700 transition hover:bg-emerald-100"
            aria-label="Dismiss notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Body */}
      {sectionKey === "store" ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:rounded-3xl sm:p-7">
          {renderStoreCollection()}
        </div>
      ) : !storeLoading && !selectedStore && requiresSelectedStore ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center sm:rounded-3xl sm:p-12">
          <Store size={32} className="mx-auto mb-3 text-orange-500" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            No store selected
          </h3>
          <p className="mt-1.5 text-sm text-slate-500">
            Create or select a store to manage its data.
          </p>
        </div>
      ) : (
        <>
          {sectionKey === "store-settings" && selectedStore && (
            <>
              <StorefrontTemplatePicker
                store={selectedStore}
                onApplied={(template) => {
                  storeContext.setSelectedStore?.({
                    ...selectedStore,
                    storefront_template: template,
                  });
                }}
              />
              <MyStoreSection />
            </>
          )}

          {sectionKey === "products" && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:rounded-3xl sm:p-7">
              {renderProducts()}
            </div>
          )}

          {sectionKey === "categories" && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:rounded-3xl sm:p-7">
              {renderCategories()}
            </div>
          )}

          {sectionKey === "orders" && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:rounded-3xl sm:p-7">
              {renderOrders()}
            </div>
          )}

          {sectionKey === "analytics" && renderAnalytics()}

          {sectionKey === "payments" && selectedStore && (
            <div className="space-y-4">
              {paymentAccountError && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">
                      Unable to load payment settings
                    </p>
                    <p className="mt-0.5 text-xs">{paymentAccountError}</p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:rounded-3xl sm:p-8">
                <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-500/15 sm:h-13 sm:w-13">
                      <CreditCard size={22} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        PayMongo
                      </h2>
                      <p className="truncate text-xs text-slate-500 sm:text-sm">
                        GCash payments for {selectedStore.name}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${
                      paymentAccount?.connection_status === "connected"
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                        : paymentAccount?.connection_status === "pending"
                          ? "bg-amber-50 text-amber-700 ring-amber-600/20"
                          : paymentAccount?.connection_status === "restricted"
                            ? "bg-rose-50 text-rose-700 ring-rose-600/20"
                            : "bg-slate-100 text-slate-600 ring-slate-500/20"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        paymentAccount?.connection_status === "connected"
                          ? "bg-emerald-500"
                          : paymentAccount?.connection_status === "pending"
                            ? "bg-amber-500"
                            : paymentAccount?.connection_status === "restricted"
                              ? "bg-rose-500"
                              : "bg-slate-400"
                      }`}
                    />
                    {paymentAccount?.connection_status === "connected"
                      ? "Connected"
                      : paymentAccount?.connection_status === "pending"
                        ? "Pending"
                        : paymentAccount?.connection_status === "restricted"
                          ? "Restricted"
                          : paymentAccount?.connection_status === "disconnected"
                            ? "Disconnected"
                            : "Not connected"}
                  </span>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:mt-6 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 rounded-xl bg-white p-2.5 text-slate-700 ring-1 ring-slate-200/80">
                      <ShieldCheck size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        Connect your own PayMongo account
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                        Each store uses its own PayMongo account so payouts go
                        directly to your store instead of being pooled.
                      </p>
                    </div>
                  </div>

                  {paymentAccountLoading ? (
                    <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                      <RefreshCw size={15} className="animate-spin" />
                      Checking connection status...
                    </div>
                  ) : (
                    <dl className="mt-5 divide-y divide-slate-200/70 border-t border-slate-200/70 text-xs sm:text-sm">
                      <div className="flex items-center justify-between gap-3 py-3">
                        <dt className="text-slate-500">Connection status</dt>
                        <dd className="font-semibold capitalize text-slate-900">
                          {paymentAccount?.connection_status?.replaceAll(
                            "_",
                            " "
                          ) || "Not connected"}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 py-3">
                        <dt className="text-slate-500">GCash</dt>
                        <dd className="font-semibold text-slate-900">
                          {paymentAccount?.gcash_enabled
                            ? "Enabled"
                            : "Not configured"}
                        </dd>
                      </div>
                      {paymentAccount?.account_id && (
                        <div className="flex items-center justify-between gap-3 py-3">
                          <dt className="text-slate-500">Account ID</dt>
                          <dd className="max-w-[58%] truncate rounded-md bg-white px-2 py-0.5 font-mono text-xs text-slate-700 ring-1 ring-slate-200">
                            {paymentAccount.account_id}
                          </dd>
                        </div>
                      )}
                    </dl>
                  )}

                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50 p-3.5 sm:p-4">
                    <Clock3
                      size={18}
                      className="mt-0.5 shrink-0 text-amber-700"
                    />
                    <div className="text-xs leading-relaxed text-amber-900 sm:text-sm">
                      <p className="font-semibold">
                        PayMongo linking is not available yet
                      </p>
                      <p className="mt-0.5 text-amber-800">
                        Linked Accounts require PayMongo platform approval. You can
                        continue managing your store while this is pending.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled
                    title="Available after MineYu receives PayMongo Linked Accounts approval"
                    className="mt-5 inline-flex min-h-[44px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3 text-sm font-semibold text-slate-500 sm:w-auto"
                  >
                    <CreditCard size={17} />
                    Connect PayMongo (Coming soon)
                  </button>
                </div>

                <p className="mt-4 text-xs text-slate-400">
                  For security, secret keys and webhook signing secrets are never
                  requested or stored in this dashboard.
                </p>
              </div>
            </div>
          )}

          {![
            "store",
            "store-settings",
            "products",
            "categories",
            "orders",
            "analytics",
            "payments",
          ].includes(sectionKey) && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:rounded-3xl sm:p-8">
              <div className="mb-5 flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-orange-500" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Available features
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {section.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                      <Check size={14} strokeWidth={2.5} />
                    </div>
                    <p className="text-sm font-medium text-slate-700">
                      {feature}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-10 text-center sm:mt-7 sm:px-6 sm:py-12">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
                  <Icon size={22} />
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {section.title} management
                </h3>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                  Manage {section.title.toLowerCase()} for {selectedStore?.name}.
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* Import Products Excel Modal */}
      {showImportModal && selectedStore && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 font-sans backdrop-blur-xs sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-4 sm:p-6">
              <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-500/15 sm:h-11 sm:w-11">
                  <FileSpreadsheet size={20} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display truncate text-base font-bold text-slate-900 sm:text-lg">
                    Import Products from Excel
                  </h2>
                  <p className="truncate text-xs text-slate-500">
                    Bulk upload products into {selectedStore.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={importingProducts}
                onClick={closeImportModal}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Close import modal"
              >
                <X size={19} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Need a formatting guide?
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Download an example for this store&apos;s industry. New
                    categories are created automatically. The existing
                    &quot;sizes&quot; column stores sizes, variants, packages, or
                    other options.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadImportTemplate}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:text-orange-600"
                >
                  <Download size={14} />
                  Download Template
                </button>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/40 px-4 py-7 text-center transition hover:border-orange-400 hover:bg-orange-50/30 sm:px-6 sm:py-8">
                <input
                  ref={importFileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => void handleImportFileChange(e)}
                  className="sr-only"
                  disabled={importingProducts}
                />
                <Upload className="mb-2.5 h-7 w-7 text-orange-500" />
                <p className="text-sm font-semibold text-slate-900">
                  {importFileName
                    ? `Selected: ${importFileName}`
                    : "Tap to upload Excel file"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Supports .xlsx, .xls, and .csv
                </p>
              </label>

              {(importParseError || importSubmitError) && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{importParseError || importSubmitError}</span>
                </div>
              )}

              {importRows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                      <CheckCircle2 size={14} />
                      <span className="tabular-nums">
                        {validImportRows.length}
                      </span>{" "}
                      valid{" "}
                      {validImportRows.length === 1 ? "product" : "products"}{" "}
                      ready
                    </span>
                    {invalidImportCount > 0 && (
                      <span className="font-semibold text-rose-600">
                        <span className="tabular-nums">
                          {invalidImportCount}
                        </span>{" "}
                        row(s) will be skipped due to errors
                      </span>
                    )}
                  </div>

                  <div className="max-h-60 overflow-auto rounded-2xl border border-slate-200/80">
                    <table className="w-full min-w-[540px] text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-3 py-2.5">Row</th>
                          <th className="px-3 py-2.5">Name</th>
                          <th className="px-3 py-2.5">Category</th>
                          <th className="px-3 py-2.5">Price</th>
                          <th className="px-3 py-2.5">
                            {industryExample.optionLabel}
                          </th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importRows.map((row) => (
                          <tr
                            key={row.rowNumber}
                            className={
                              row.error ? "bg-rose-50/50" : "bg-white"
                            }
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
                              {formatPrice(row.price)}
                            </td>
                            <td className="px-3 py-2 tabular-nums text-slate-500">
                              {row.sizes.length > 0
                                ? `${row.sizes.length} option(s)`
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

            <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:p-6">
              <button
                type="button"
                disabled={importingProducts}
                onClick={closeImportModal}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importingProducts || validImportRows.length === 0}
                onClick={() => void handleImportProducts()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {importingProducts ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    Import{" "}
                    {validImportRows.length > 0 ? (
                      <span className="tabular-nums">
                        {validImportRows.length}
                      </span>
                    ) : null}{" "}
                    Products
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Categories Excel Modal */}
      {showCategoryImportModal && selectedStore && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 font-sans backdrop-blur-xs sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-4 sm:p-6">
              <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-inset ring-orange-500/15 sm:h-11 sm:w-11">
                  <FileSpreadsheet size={20} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display truncate text-base font-bold text-slate-900 sm:text-lg">
                    Import Categories from Excel
                  </h2>
                  <p className="truncate text-xs text-slate-500">
                    Bulk upload categories into {selectedStore.name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={importingCategories}
                onClick={closeCategoryImportModal}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Close category import modal"
              >
                <X size={19} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Need a category template?
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Industry examples are included. Columns: name, description,
                    image_url, sort_order, is_active.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCategoryTemplate}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:text-orange-600"
                >
                  <Download size={14} />
                  Download Template
                </button>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/40 px-4 py-7 text-center transition hover:border-orange-400 hover:bg-orange-50/30 sm:px-6 sm:py-8">
                <input
                  ref={catImportFileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => void handleCategoryImportFileChange(e)}
                  className="sr-only"
                  disabled={importingCategories}
                />
                <Upload className="mb-2.5 h-7 w-7 text-orange-500" />
                <p className="text-sm font-semibold text-slate-900">
                  {catImportFileName
                    ? `Selected: ${catImportFileName}`
                    : "Tap to upload Excel file"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Supports .xlsx, .xls, and .csv
                </p>
              </label>

              {(catImportParseError || catImportSubmitError) && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{catImportParseError || catImportSubmitError}</span>
                </div>
              )}

              {catImportRows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                      <CheckCircle2 size={14} />
                      <span className="tabular-nums">
                        {validCategoryRows.length}
                      </span>{" "}
                      valid{" "}
                      {validCategoryRows.length === 1
                        ? "category"
                        : "categories"}{" "}
                      ready
                    </span>
                    {skippedCategoryCount > 0 && (
                      <span className="font-semibold text-amber-700">
                        <span className="tabular-nums">
                          {skippedCategoryCount}
                        </span>{" "}
                        row(s) skipped (duplicate or invalid)
                      </span>
                    )}
                  </div>

                  <div className="max-h-60 overflow-auto rounded-2xl border border-slate-200/80">
                    <table className="w-full min-w-[420px] text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-3 py-2.5">Row</th>
                          <th className="px-3 py-2.5">Name</th>
                          <th className="px-3 py-2.5">Order</th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {catImportRows.map((row) => (
                          <tr
                            key={row.rowNumber}
                            className={
                              row.error ? "bg-amber-50/40" : "bg-white"
                            }
                          >
                            <td className="px-3 py-2 tabular-nums text-slate-400">
                              {row.rowNumber}
                            </td>
                            <td className="px-3 py-2 font-medium text-slate-900">
                              {row.name || (
                                <span className="text-rose-600">Missing</span>
                              )}
                            </td>
                            <td className="px-3 py-2 tabular-nums text-slate-600">
                              {row.sort_order}
                            </td>
                            <td className="px-3 py-2">
                              {row.error ? (
                                <span className="font-semibold text-amber-700">
                                  {row.error}
                                </span>
                              ) : (
                                <span className="text-emerald-700">
                                  {row.is_active ? "Active" : "Inactive"}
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

            <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:p-6">
              <button
                type="button"
                disabled={importingCategories}
                onClick={closeCategoryImportModal}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  importingCategories || validCategoryRows.length === 0
                }
                onClick={() => void handleImportCategories()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {importingCategories ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    Import{" "}
                    {validCategoryRows.length > 0 ? (
                      <span className="tabular-nums">
                        {validCategoryRows.length}
                      </span>
                    ) : null}{" "}
                    Categories
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Product Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 font-sans backdrop-blur-xs sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-slate-200/80 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="mb-4 flex items-center justify-between sm:mb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 sm:h-12 sm:w-12">
                <Trash2 size={20} />
              </div>
              <button
                type="button"
                disabled={!!deletingProductId}
                onClick={() => {
                  setProductToDelete(null);
                  setDeleteError("");
                }}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X size={19} />
              </button>
            </div>

            <h2 className="font-display text-lg font-bold text-slate-900">
              Delete product?
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900">
                {productToDelete.name}
              </span>
              ? This cannot be undone.
            </p>

            {deleteError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {deleteError}
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!!deletingProductId}
                onClick={() => {
                  setProductToDelete(null);
                  setDeleteError("");
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!!deletingProductId}
                onClick={() => void handleDeleteProduct()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deletingProductId === productToDelete.id ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Category Modal */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 font-sans backdrop-blur-xs sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl border border-slate-200/80 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="mb-4 flex items-center justify-between sm:mb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 sm:h-12 sm:w-12">
                <Trash2 size={20} />
              </div>
              <button
                type="button"
                disabled={!!deletingCategoryId}
                onClick={() => {
                  setCategoryToDelete(null);
                  setDeleteCategoryError("");
                }}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X size={19} />
              </button>
            </div>

            <h2 className="font-display text-lg font-bold text-slate-900">
              Delete category?
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900">
                {categoryToDelete.name}
              </span>
              ? Categories with assigned products cannot be deleted.
            </p>

            {deleteCategoryError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {deleteCategoryError}
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!!deletingCategoryId}
                onClick={() => {
                  setCategoryToDelete(null);
                  setDeleteCategoryError("");
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!!deletingCategoryId}
                onClick={() => void handleDeleteCategory()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deletingCategoryId === categoryToDelete.id ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardSectionPage;

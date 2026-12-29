
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Save,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";
import type { StoreIndustry } from "../../types";

// ============================================
// TYPES
// ============================================

interface ProductCategory {
  id: string;
  name: string;
}

interface ProductSize {
  id?: string;
  sizeName: string;
  price: string;
  stock: string;
  isAvailable: boolean;
}

type ProductStatus = "available" | "soldout" | "hidden";

interface ProductFormConfig {
  productPlaceholder: string;
  descriptionPlaceholder: string;
  variationTitle: string;
  variationDescription: string;
  variationNamePlaceholder: string;
  inventoryDescription: string;
}

// ============================================
// INDUSTRY CONFIGURATION
// ============================================

const PRODUCT_FORM_CONFIG: Record<
  StoreIndustry,
  ProductFormConfig
> = {
  food_beverage: {
    productPlaceholder: "e.g. Strawberry Fruit Soda",
    descriptionPlaceholder: "Describe the food or beverage...",
    variationTitle: "Product Sizes / Variations",
    variationDescription:
      "Add sizes, flavors, or serving options with their own prices and stock.",
    variationNamePlaceholder: "e.g. 12oz, 16oz, Hot, Iced",
    inventoryDescription:
      "Track the available quantity of your food or beverage products.",
  },

  fashion_apparel: {
    productPlaceholder: "e.g. Oversized Cotton Shirt",
    descriptionPlaceholder:
      "Describe the clothing item, material, and fit...",
    variationTitle: "Sizes / Colors / Variations",
    variationDescription:
      "Add clothing sizes, colors, styles, or other variations.",
    variationNamePlaceholder:
      "e.g. Small, Medium, Large, Black",
    inventoryDescription:
      "Track the available quantity of your clothing items.",
  },

  beauty_personal_care: {
    productPlaceholder: "e.g. Hydrating Facial Serum",
    descriptionPlaceholder:
      "Describe the product, ingredients, and benefits...",
    variationTitle: "Shades / Sizes / Variations",
    variationDescription:
      "Add different shades, volumes, scents, or options.",
    variationNamePlaceholder:
      "e.g. 30ml, 50ml, Light Shade",
    inventoryDescription:
      "Track the available quantity of your beauty products.",
  },

  health_wellness: {
    productPlaceholder: "e.g. Wellness Starter Kit",
    descriptionPlaceholder:
      "Describe the product and its details...",
    variationTitle: "Options / Variations",
    variationDescription:
      "Add different sizes, packages, or available options.",
    variationNamePlaceholder:
      "e.g. Small Pack, Large Pack",
    inventoryDescription:
      "Track the available quantity of your products.",
  },

  electronics_gadgets: {
    productPlaceholder: "e.g. Wireless Bluetooth Earbuds",
    descriptionPlaceholder:
      "Describe the product specifications and features...",
    variationTitle: "Models / Specifications / Variations",
    variationDescription:
      "Add storage capacities, colors, models, or specifications.",
    variationNamePlaceholder:
      "e.g. 128GB, 256GB, Black",
    inventoryDescription:
      "Track the available quantity of your electronics and gadgets.",
  },

  home_living: {
    productPlaceholder: "e.g. Minimalist Table Lamp",
    descriptionPlaceholder:
      "Describe the item, materials, and dimensions...",
    variationTitle: "Sizes / Styles / Variations",
    variationDescription:
      "Add different sizes, colors, materials, or styles.",
    variationNamePlaceholder:
      "e.g. Small, Medium, Walnut",
    inventoryDescription:
      "Track the available quantity of your home and living products.",
  },

  grocery_convenience: {
    productPlaceholder: "e.g. Premium Jasmine Rice",
    descriptionPlaceholder:
      "Describe the item, weight, and packaging...",
    variationTitle: "Weights / Sizes / Variations",
    variationDescription:
      "Add different weights, package sizes, or options.",
    variationNamePlaceholder:
      "e.g. 500g, 1kg, 5kg",
    inventoryDescription:
      "Track the available quantity of your grocery products.",
  },

  retail_general: {
    productPlaceholder: "e.g. Everyday Essentials Set",
    descriptionPlaceholder: "Describe your product...",
    variationTitle: "Product Options / Variations",
    variationDescription:
      "Add different sizes, colors, models, or options.",
    variationNamePlaceholder:
      "e.g. Small, Black, Premium",
    inventoryDescription:
      "Track the available quantity of your products.",
  },

  arts_crafts_gifts: {
    productPlaceholder: "e.g. Personalized Gift Box",
    descriptionPlaceholder:
      "Describe the item, materials, and customization...",
    variationTitle: "Styles / Customizations / Variations",
    variationDescription:
      "Add different designs, sizes, colors, or customization options.",
    variationNamePlaceholder:
      "e.g. Small, Floral, Personalized",
    inventoryDescription:
      "Track the available quantity of your handmade products.",
  },

  services: {
    productPlaceholder: "e.g. Premium Photography Package",
    descriptionPlaceholder:
      "Describe the service, inclusions, and terms...",
    variationTitle: "Packages / Service Options",
    variationDescription:
      "Add different packages, service levels, or options.",
    variationNamePlaceholder:
      "e.g. Basic, Standard, Premium",
    inventoryDescription:
      "Use inventory tracking when your service has limited slots or capacity.",
  },

  other: {
    productPlaceholder: "Enter your product name",
    descriptionPlaceholder:
      "Describe your product or offering...",
    variationTitle: "Options / Variations",
    variationDescription:
      "Add different sizes, types, packages, or options.",
    variationNamePlaceholder:
      "e.g. Option 1, Option 2",
    inventoryDescription:
      "Track the available quantity of your products.",
  },
};

// ============================================
// COMPONENT
// ============================================

export default function EditProductPage() {
  const navigate = useNavigate();
  const { productId } = useParams();
  const [searchParams] = useSearchParams();

  const { selectedStore, loading: storeLoading } =
    useDashboardStore();

  const storeId =
    searchParams.get("storeId") || selectedStore?.id;

  const industry: StoreIndustry =
    selectedStore?.industry || "other";

  const formConfig = PRODUCT_FORM_CONFIG[industry];

  // ==========================================
  // FORM STATES
  // ==========================================

  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [stock, setStock] = useState("0");
  const [status, setStatus] =
    useState<ProductStatus>("available");
  const [trackInventory, setTrackInventory] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [sizes, setSizes] = useState<ProductSize[]>([]);

  // ==========================================
  // FETCH PRODUCT
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    if (storeLoading) return;

    if (
      !selectedStore ||
      !storeId ||
      selectedStore.id !== storeId
    ) {
      setError("Please select a valid store first.");
      setLoading(false);
      return;
    }

    if (!productId) {
      setError("Product ID is missing.");
      setLoading(false);
      return;
    }

    const fetchProduct = async () => {
      setLoading(true);
      setError("");

      try {
        const [
          categoryResult,
          productResult,
          sizesResult,
        ] = await Promise.all([
          supabase
            .from("categories")
            .select("id, name")
            .eq("store_id", storeId)
            .order("sort_order", { ascending: true }),

          supabase
            .from("products")
            .select("*")
            .eq("id", productId)
            .eq("store_id", storeId)
            .single(),

          supabase
            .from("product_sizes")
            .select("*")
            .eq("product_id", productId)
            .order("sort_order", { ascending: true }),
        ]);

        if (categoryResult.error) {
          throw categoryResult.error;
        }

        if (productResult.error) {
          throw productResult.error;
        }

        if (sizesResult.error) {
          throw sizesResult.error;
        }

        if (cancelled) return;

        const product = productResult.data;

        setCategories(categoryResult.data || []);
        setName(product.name || "");
        setDescription(product.description || "");
        setCategoryId(product.category_id || "");

        setPrice(String(product.price ?? ""));

        setCompareAtPrice(
          product.compare_at_price != null
            ? String(product.compare_at_price)
            : ""
        );

        setImageUrl(product.image_url || "");
        setStock(String(product.stock ?? 0));

        setStatus(
          product.status || "available"
        );

        setTrackInventory(
          product.track_inventory ?? true
        );

        setIsFeatured(
          product.is_featured ?? false
        );

        setSizes(
          (sizesResult.data || []).map((size) => ({
            id: size.id,
            sizeName: size.size_name || "",
            price: String(size.price ?? ""),
            stock: String(size.stock ?? 0),
            isAvailable: size.is_available ?? true,
          }))
        );
      } catch (err) {
        console.error("Error loading product:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load product."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [
    storeId,
    productId,
    selectedStore?.id,
    storeLoading,
  ]);

  // ==========================================
  // VARIATIONS
  // ==========================================

  const addSize = () => {
    setSizes((current) => [
      ...current,
      {
        sizeName: "",
        price: "",
        stock: "0",
        isAvailable: true,
      },
    ]);
  };

  const updateSize = (
    index: number,
    field: keyof ProductSize,
    value: string | boolean
  ) => {
    setSizes((current) =>
      current.map((size, i) =>
        i === index
          ? { ...size, [field]: value }
          : size
      )
    );
  };

  const removeSize = (index: number) => {
    setSizes((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  // ==========================================
  // SUBMIT PRODUCT
  // ==========================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !selectedStore ||
      !storeId ||
      selectedStore.id !== storeId ||
      !productId
    ) {
      setError("Missing or invalid store or product information.");
      return;
    }

    if (!name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      setError("Please enter a valid product price.");
      return;
    }

    if (
      compareAtPrice !== "" &&
      (!Number.isFinite(Number(compareAtPrice)) ||
        Number(compareAtPrice) < 0)
    ) {
      setError("Please enter a valid compare-at price.");
      return;
    }

    if (
      compareAtPrice !== "" &&
      Number(compareAtPrice) <= Number(price)
    ) {
      setError(
        "Compare-at price should be higher than the regular price."
      );
      return;
    }

    if (
      trackInventory &&
      (stock === "" ||
        !Number.isInteger(Number(stock)) ||
        Number(stock) < 0)
    ) {
      setError("Please enter a valid stock quantity.");
      return;
    }

    if (
      sizes.some(
        (size) =>
          !size.sizeName.trim() ||
          size.price === "" ||
          !Number.isFinite(Number(size.price)) ||
          Number(size.price) < 0 ||
          size.stock === "" ||
          !Number.isInteger(Number(size.stock)) ||
          Number(size.stock) < 0
      )
    ) {
      setError(
        "Please complete all variation names, prices, and valid stock quantities."
      );
      return;
    }

    if (
      sizes.some((size, index) =>
        sizes.some(
          (other, otherIndex) =>
            index !== otherIndex &&
            size.sizeName.trim().toLowerCase() ===
              other.sizeName.trim().toLowerCase()
        )
      )
    ) {
      setError("Variation names must be unique.");
      return;
    }

    if (imageUrl.trim()) {
      try {
        const parsed = new URL(imageUrl.trim());

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error();
        }
      } catch {
        setError("Please provide a valid image URL.");
        return;
      }
    }

    setSaving(true);

    try {
      // =====================================
      // 1. UPDATE PRODUCT
      // =====================================

      const { error: updateError } = await supabase
        .from("products")
        .update({
          category_id: categoryId || null,
          name: name.trim(),
          description: description.trim() || null,
          image_url: imageUrl.trim() || null,
          images: imageUrl.trim()
            ? [imageUrl.trim()]
            : [],
          price: Number(price),
          compare_at_price:
            compareAtPrice === ""
              ? null
              : Number(compareAtPrice),
          stock: trackInventory
            ? Number(stock)
            : null,
          status,
          track_inventory: trackInventory,
          is_featured: isFeatured,
          updated_at: new Date().toISOString(),
        })
        .eq("id", productId)
        .eq("store_id", storeId);

      if (updateError) throw updateError;

      // =====================================
      // 2. REPLACE PRODUCT VARIATIONS
      // =====================================

      const { error: deleteError } = await supabase
        .from("product_sizes")
        .delete()
        .eq("product_id", productId);

      if (deleteError) throw deleteError;

      if (sizes.length > 0) {
        const sizeRows = sizes.map((size, index) => ({
          product_id: productId,
          size_name: size.sizeName.trim(),
          price: Number(size.price),
          stock: Number(size.stock),
          is_available: size.isAvailable,
          sort_order: index,
        }));

        const { error: insertError } = await supabase
          .from("product_sizes")
          .insert(sizeRows);

        if (insertError) throw insertError;
      }

      setSuccess("Product updated successfully!");

      setTimeout(() => {
        navigate(
          `/dashboard/products?storeId=${encodeURIComponent(storeId)}`
        );
      }, 800);
    } catch (err) {
      console.error("Error updating product:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update product."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading || storeLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2
          className="animate-spin text-orange-500"
          size={30}
        />
      </div>
    );
  }

  // ==========================================
  // ERROR / INVALID STORE
  // ==========================================

  if (error && !name) {
    return (
      <div className="p-6">
        <Link
          to="/dashboard/products"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          Back to Products
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
          {error}
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN FORM
  // ==========================================

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6">
      {/* HEADER */}

      <div className="mb-6">
        <Link
          to={`/dashboard/products?storeId=${encodeURIComponent(
            storeId || ""
          )}`}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          Back to Products
        </Link>

        <h1 className="text-2xl font-bold text-gray-900">
          Edit Product
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Update your product information, pricing, inventory, and variations.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* BASIC INFORMATION */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            Basic Information
          </h2>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Product Name *
              </label>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={120}
                placeholder={formConfig.productPlaceholder}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder={formConfig.descriptionPlaceholder}
                className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Category
              </label>

              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-orange-400"
              >
                <option value="">Uncategorized</option>

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* PRODUCT IMAGE */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Product Image
          </h2>

          <label className="mb-2 block text-sm font-medium text-gray-700">
            Image URL
          </label>

          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://example.com/product.jpg"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
          />

          {imageUrl && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-gray-500">
                Image Preview
              </p>

              <img
                src={imageUrl}
                alt="Product preview"
                className="h-40 w-40 rounded-xl border border-gray-200 object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                onLoad={(e) => {
                  e.currentTarget.style.display = "block";
                }}
              />
            </div>
          )}
        </section>

        {/* PRICING */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            Pricing
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Regular Price (₱) *
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Compare-at Price (₱)
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
              />
            </div>
          </div>
        </section>

        {/* VARIATIONS */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {formConfig.variationTitle}
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                {formConfig.variationDescription}
              </p>
            </div>

            <button
              type="button"
              onClick={addSize}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-orange-200 px-3 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
            >
              <Plus size={16} />
              Add Variation
            </button>
          </div>

          {sizes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">
              <p className="text-sm text-gray-500">
                No variations added.
              </p>

              <button
                type="button"
                onClick={addSize}
                className="mt-2 text-sm font-semibold text-orange-600 hover:text-orange-700"
              >
                + Add a variation
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {sizes.map((size, index) => (
                <div
                  key={size.id || index}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-700">
                      Variation {index + 1}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeSize(index)}
                      className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                      title="Remove variation"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">
                        Variation Name *
                      </label>

                      <input
                        value={size.sizeName}
                        onChange={(e) =>
                          updateSize(
                            index,
                            "sizeName",
                            e.target.value
                          )
                        }
                        placeholder={formConfig.variationNamePlaceholder}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">
                        Price (₱) *
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={size.price}
                        onChange={(e) =>
                          updateSize(
                            index,
                            "price",
                            e.target.value
                          )
                        }
                        placeholder="0.00"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-600">
                        Stock
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={size.stock}
                        onChange={(e) =>
                          updateSize(
                            index,
                            "stock",
                            e.target.value
                          )
                        }
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                      />
                    </div>
                  </div>

                  <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={size.isAvailable}
                      onChange={(e) =>
                        updateSize(
                          index,
                          "isAvailable",
                          e.target.checked
                        )
                      }
                      className="h-4 w-4 accent-orange-500"
                    />
                    Available for ordering
                  </label>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* INVENTORY */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            Inventory
          </h2>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Product Stock
            </label>

            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              disabled={!trackInventory}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-orange-400 disabled:bg-gray-50 disabled:text-gray-400"
            />
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={trackInventory}
              onChange={(e) => setTrackInventory(e.target.checked)}
              className="mt-1 h-4 w-4 accent-orange-500"
            />

            <span>
              <span className="block text-sm font-medium text-gray-800">
                Track inventory
              </span>

              <span className="text-xs text-gray-500">
                {formConfig.inventoryDescription}
              </span>
            </span>
          </label>
        </section>

        {/* PRODUCT SETTINGS */}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-gray-900">
            Product Settings
          </h2>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Product Status
            </label>

            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as ProductStatus)
              }
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-orange-400"
            >
              <option value="available">Available</option>
              <option value="soldout">Sold Out</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="mt-1 h-4 w-4 accent-orange-500"
            />

            <span>
              <span className="block text-sm font-medium text-gray-800">
                Featured Product
              </span>

              <span className="text-xs text-gray-500">
                Highlight this product on your storefront.
              </span>
            </span>
          </label>
        </section>

        {/* FEEDBACK */}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        {/* ACTIONS */}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            to={`/dashboard/products?storeId=${encodeURIComponent(
              storeId || ""
            )}`}
            className="inline-flex items-center justify-center rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save size={17} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

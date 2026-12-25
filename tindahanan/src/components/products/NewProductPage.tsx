
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";

// ============================================
// TYPES
// ============================================

interface Category {
  id: string;
  name: string;
  is_active: boolean;
}

interface ProductSizeInput {
  sizeName: string;
  price: number;
  stock: number | null;
}

type ProductStatus = "available" | "soldout" | "hidden";

// ============================================
// COMPONENT
// ============================================

function NewProductPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { selectedStore, loading: storeLoading } =
    useDashboardStore();

  const requestedStoreId = searchParams.get("storeId");

  const storeId =
    requestedStoreId || selectedStore?.id || "";

  // ==========================================
  // FORM STATES
  // ==========================================

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");

  const [image, setImage] = useState("");
  const [additionalImages, setAdditionalImages] = useState("");

  const [trackInventory, setTrackInventory] = useState(false);
  const [stock, setStock] = useState("");

  const [status, setStatus] =
    useState<ProductStatus>("available");

  const [sizes, setSizes] = useState<ProductSizeInput[]>([]);
  const [sizeName, setSizeName] = useState("");
  const [sizePrice, setSizePrice] = useState("");
  const [sizeStock, setSizeStock] = useState("");

  const [isFeatured, setIsFeatured] = useState(false);

  // ==========================================
  // FETCH CATEGORIES
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchCategories = async () => {
      if (storeLoading) return;

      if (!selectedStore || selectedStore.id !== storeId) {
        setCategories([]);
        setLoadingCategories(false);
        return;
      }

      try {
        setLoadingCategories(true);
        setError("");

        const { data, error: categoryError } = await supabase
          .from("categories")
          .select("id, name, is_active")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (categoryError) throw categoryError;

        if (cancelled) return;

        const categoryList = (data || []) as Category[];

        setCategories(categoryList);

        setCategoryId((current) => {
          if (
            current &&
            categoryList.some((category) => category.id === current)
          ) {
            return current;
          }

          return categoryList[0]?.id || "";
        });
      } catch (err) {
        console.error("Failed to load categories:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load categories."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingCategories(false);
        }
      }
    };

    void fetchCategories();

    return () => {
      cancelled = true;
    };
  }, [storeId, selectedStore?.id, storeLoading]);

  // ==========================================
  // ADD SIZE
  // ==========================================

  const addSize = () => {
    setError("");

    if (!sizeName.trim()) {
      setError("Please enter a size name.");
      return;
    }

    if (sizePrice === "" || Number(sizePrice) < 0) {
      setError("Please enter a valid size price.");
      return;
    }

    if (
      sizes.some(
        (size) =>
          size.sizeName.toLowerCase() ===
          sizeName.trim().toLowerCase()
      )
    ) {
      setError("This size has already been added.");
      return;
    }

    if (
      sizeStock !== "" &&
      (!Number.isInteger(Number(sizeStock)) ||
        Number(sizeStock) < 0)
    ) {
      setError("Size stock must be a valid non-negative number.");
      return;
    }

    setSizes((previous) => [
      ...previous,
      {
        sizeName: sizeName.trim(),
        price: Number(sizePrice),
        stock:
          sizeStock === "" ? null : Number(sizeStock),
      },
    ]);

    setSizeName("");
    setSizePrice("");
    setSizeStock("");
  };

  // ==========================================
  // REMOVE SIZE
  // ==========================================

  const removeSize = (index: number) => {
    setSizes((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // ==========================================
  // IMAGE URLS
  // ==========================================

  const getAdditionalImageUrls = () => {
    return additionalImages
      .split(/[\n,]+/)
      .map((url) => url.trim())
      .filter(Boolean);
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

    if (!selectedStore || selectedStore.id !== storeId) {
      setError("Please select the correct store first.");
      return;
    }

    if (!name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    if (price === "" || Number(price) < 0) {
      setError("Please enter a valid product price.");
      return;
    }

    if (
      originalPrice !== "" &&
      Number(originalPrice) < 0
    ) {
      setError("Original price cannot be negative.");
      return;
    }

    if (
      originalPrice !== "" &&
      Number(originalPrice) <= Number(price)
    ) {
      setError("Original price should be higher than the selling price.");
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

    const allImages = [
      image.trim(),
      ...getAdditionalImageUrls(),
    ].filter(Boolean);

    const invalidImage = allImages.find((url) => {
      try {
        const parsed = new URL(url);
        return !["http:", "https:"].includes(parsed.protocol);
      } catch {
        return true;
      }
    });

    if (invalidImage) {
      setError("Please provide valid image URLs.");
      return;
    }

    try {
      setSaving(true);

      // =====================================
      // 1. INSERT PRODUCT
      // =====================================

      const productPayload = {
        store_id: selectedStore.id,
        category_id: categoryId,
        name: name.trim(),
        description: description.trim() || null,
        image_url: image.trim() || null,
        images: allImages,
        price: Number(price),
        compare_at_price:
          originalPrice === ""
            ? null
            : Number(originalPrice),
        status,
        stock: trackInventory
          ? Number(stock)
          : null,
        track_inventory: trackInventory,
        is_featured: isFeatured,
        sort_order: 0,
      };

      const {
        data: productData,
        error: productError,
      } = await supabase
        .from("products")
        .insert(productPayload)
        .select("id")
        .single();

      if (productError) throw productError;

      if (!productData?.id) {
        throw new Error("Product was created but its ID was not returned.");
      }

      // =====================================
      // 2. INSERT PRODUCT SIZES
      // =====================================

      if (sizes.length > 0) {
        const sizePayload = sizes.map((size, index) => ({
          product_id: productData.id,
          size_name: size.sizeName,
          price: size.price,
          stock: size.stock,
          is_available: true,
          sort_order: index,
        }));

        const { error: sizeError } = await supabase
          .from("product_sizes")
          .insert(sizePayload);

        if (sizeError) {
          // Remove the product if its sizes could not be saved.
          const { error: rollbackError } = await supabase
            .from("products")
            .delete()
            .eq("id", productData.id)
            .eq("store_id", selectedStore.id);

          if (rollbackError) {
            console.error(
              "Product rollback failed:",
              rollbackError
            );
          }

          throw sizeError;
        }
      }

      setSuccess("Product created successfully!");

      // Return to the selected store's product list.
      setTimeout(() => {
        navigate(
          `/dashboard/products?storeId=${encodeURIComponent(
            selectedStore.id
          )}`,
          { replace: true }
        );
      }, 800);
    } catch (err) {
      console.error("Failed to create product:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to create product."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING / STORE VALIDATION
  // ==========================================

  if (storeLoading || loadingCategories) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2
          size={28}
          className="animate-spin text-orange-500 mb-3"
        />
        <p className="text-sm text-gray-500">
          Preparing product form...
        </p>
      </div>
    );
  }

  if (!selectedStore || selectedStore.id !== storeId) {
    return (
      <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
        <h2 className="font-bold text-gray-800">
          Store not found
        </h2>

        <p className="text-sm text-gray-400 mt-2">
          Please select a store before creating a product.
        </p>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mt-5 px-5 py-3 bg-orange-500 text-white rounded-xl text-sm font-semibold"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  // ==========================================
  // MAIN FORM
  // ==========================================

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* HEADER */}

      <div>
        <button
          type="button"
          onClick={() =>
            navigate(
              `/dashboard/products?storeId=${encodeURIComponent(
                selectedStore.id
              )}`
            )
          }
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-orange-500 mb-5"
        >
          <ArrowLeft size={16} />
          Back to Products
        </button>

        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          Create Product
        </h1>

        <p className="text-sm text-gray-500 mt-1">
          Add a new product to {selectedStore.name}.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* ERROR / SUCCESS */}

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 text-sm"
          >
            {success}
          </div>
        )}

        {/* BASIC INFORMATION */}

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-bold text-gray-900">
              Basic Information
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Provide the essential details of your product.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Product Name *
            </label>

            <input
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Strawberry Fruit Soda"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Description
            </label>

            <textarea
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Describe your product..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm resize-y"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Category *
            </label>

            <select
              required
              value={categoryId}
              onChange={(event) =>
                setCategoryId(event.target.value)
              }
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm bg-white"
            >
              <option value="">Select category</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            {categories.length === 0 && (
              <p className="text-xs text-red-500 mt-2">
                You need to create an active category first.
              </p>
            )}
          </div>
        </section>

        {/* PRODUCT IMAGES */}

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-bold text-gray-900">
              Product Images
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Add a main image and optional additional images using image URLs.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Main Image URL
            </label>

            <input
              type="url"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://example.com/product.jpg"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />

            {image && (
              <img
                src={image}
                alt="Product preview"
                className="mt-3 w-32 h-32 rounded-xl object-cover border border-gray-100"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Additional Image URLs
            </label>

            <textarea
              rows={3}
              value={additionalImages}
              onChange={(event) =>
                setAdditionalImages(event.target.value)
              }
              placeholder={"https://example.com/image-2.jpg\nhttps://example.com/image-3.jpg"}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm resize-y"
            />

            <p className="text-xs text-gray-400 mt-2">
              Separate image URLs using commas or new lines.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <ImagePlus size={15} />
            <span>
              Image uploads can be connected to Supabase Storage next.
            </span>
          </div>
        </section>

        {/* PRICING */}

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-bold text-gray-900">Pricing</h2>
            <p className="text-xs text-gray-400 mt-1">
              Set your product's selling price and optional original price.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Base Price (₱) *
              </label>

              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="0.00"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Original Price (₱)
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={originalPrice}
                onChange={(event) =>
                  setOriginalPrice(event.target.value)
                }
                placeholder="Optional"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
              />
            </div>
          </div>

          {/* SIZES */}

          <div className="border border-gray-200 rounded-xl p-4 space-y-4">
            <div>
              <h3 className="font-semibold text-sm text-gray-800">
                Product Sizes / Variations
              </h3>

              <p className="text-xs text-gray-400 mt-1">
                Optional. Add sizes with their own prices and stock quantities.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={sizeName}
                onChange={(event) =>
                  setSizeName(event.target.value)
                }
                placeholder="Size (e.g. 12oz)"
                className="w-full px-3 py-3 border border-gray-200 rounded-lg outline-none focus:border-orange-400 text-sm"
              />

              <input
                type="number"
                min="0"
                step="0.01"
                value={sizePrice}
                onChange={(event) =>
                  setSizePrice(event.target.value)
                }
                placeholder="Price"
                className="w-full px-3 py-3 border border-gray-200 rounded-lg outline-none focus:border-orange-400 text-sm"
              />

              <input
                type="number"
                min="0"
                step="1"
                value={sizeStock}
                onChange={(event) =>
                  setSizeStock(event.target.value)
                }
                placeholder="Stock (optional)"
                className="w-full px-3 py-3 border border-gray-200 rounded-lg outline-none focus:border-orange-400 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={addSize}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-sm font-semibold"
            >
              <Plus size={16} />
              Add Size
            </button>

            {sizes.length > 0 && (
              <div className="space-y-2 pt-2">
                {sizes.map((size, index) => (
                  <div
                    key={`${size.sizeName}-${index}`}
                    className="flex items-center justify-between gap-3 bg-gray-50 border border-gray-100 rounded-xl p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {size.sizeName}
                      </p>

                      <p className="text-xs text-gray-500 mt-1">
                        ₱{size.price.toFixed(2)}
                        {" · "}
                        {size.stock === null
                          ? "Unlimited stock"
                          : `${size.stock} in stock`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeSize(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      aria-label={`Remove ${size.sizeName}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* INVENTORY */}

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-bold text-gray-900">Inventory</h2>
            <p className="text-xs text-gray-400 mt-1">
              Manage stock and product availability.
            </p>
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={trackInventory}
              onChange={(event) => {
                setTrackInventory(event.target.checked);
                if (!event.target.checked) setStock("");
              }}
              className="mt-1 accent-orange-500"
            />

            <span>
              <span className="block text-sm font-semibold text-gray-700">
                Track inventory
              </span>

              <span className="block text-xs text-gray-400 mt-1">
                Keep track of available product stock.
              </span>
            </span>
          </label>

          {trackInventory && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Stock Quantity *
              </label>

              <input
                required
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                placeholder="Enter available stock"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Product Status
            </label>

            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as ProductStatus)
              }
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm bg-white"
            >
              <option value="available">Available</option>
              <option value="soldout">Sold Out</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
        </section>

        {/* PRODUCT LABELS */}

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-4">
          <div>
            <h2 className="font-bold text-gray-900">
              Product Labels
            </h2>

            <p className="text-xs text-gray-400 mt-1">
              Highlight products in your storefront.
            </p>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(event) =>
                setIsFeatured(event.target.checked)
              }
              className="accent-orange-500"
            />

            <span className="text-sm text-gray-700">
              Mark as Featured Product
            </span>
          </label>
        </section>

        {/* ACTIONS */}

        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              navigate(
                `/dashboard/products?storeId=${encodeURIComponent(
                  selectedStore.id
                )}`
              )
            }
            className="px-6 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={
              saving ||
              categories.length === 0 ||
              !categoryId
            }
            className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Saving Product...
              </>
            ) : (
              "Create Product"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default NewProductPage;

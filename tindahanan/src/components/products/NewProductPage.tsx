
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  Package,
  Crown,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";
import type { StoreIndustry } from "../../types";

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

interface ProductFormConfig {
  productPlaceholder: string;
  descriptionPlaceholder: string;
  variationTitle: string;
  variationDescription: string;
  variationNamePlaceholder: string;
  inventoryDescription: string;
}

// ============================================
// INDUSTRY FORM CONFIGURATION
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
      "Describe the clothing item, material, fit, and other details...",
    variationTitle: "Sizes / Colors / Variations",
    variationDescription:
      "Add clothing sizes, colors, styles, or other variations.",
    variationNamePlaceholder: "e.g. Small, Medium, Large, Black",
    inventoryDescription:
      "Track the available quantity of your clothing items.",
  },

  beauty_personal_care: {
    productPlaceholder: "e.g. Hydrating Facial Serum",
    descriptionPlaceholder:
      "Describe the product, ingredients, benefits, and usage...",
    variationTitle: "Shades / Sizes / Variations",
    variationDescription:
      "Add different shades, volumes, scents, or product variations.",
    variationNamePlaceholder: "e.g. 30ml, 50ml, Light Shade",
    inventoryDescription:
      "Track the available quantity of your beauty products.",
  },

  health_wellness: {
    productPlaceholder: "e.g. Wellness Starter Kit",
    descriptionPlaceholder:
      "Describe the product and its relevant details...",
    variationTitle: "Options / Variations",
    variationDescription:
      "Add different sizes, packages, or available options.",
    variationNamePlaceholder: "e.g. Small Pack, Large Pack",
    inventoryDescription:
      "Track the available quantity of your products.",
  },

  electronics_gadgets: {
    productPlaceholder: "e.g. Wireless Bluetooth Earbuds",
    descriptionPlaceholder:
      "Describe the product, specifications, compatibility, and features...",
    variationTitle: "Models / Specifications / Variations",
    variationDescription:
      "Add storage capacities, colors, models, or other specifications.",
    variationNamePlaceholder: "e.g. 128GB, 256GB, Black",
    inventoryDescription:
      "Track the available quantity of your electronics and gadgets.",
  },

  home_living: {
    productPlaceholder: "e.g. Minimalist Table Lamp",
    descriptionPlaceholder:
      "Describe the item, materials, dimensions, and features...",
    variationTitle: "Sizes / Styles / Variations",
    variationDescription:
      "Add different sizes, colors, materials, or styles.",
    variationNamePlaceholder: "e.g. Small, Medium, Walnut",
    inventoryDescription:
      "Track the available quantity of your home and living products.",
  },

  grocery_convenience: {
    productPlaceholder: "e.g. Premium Jasmine Rice",
    descriptionPlaceholder:
      "Describe the item, weight, packaging, or other details...",
    variationTitle: "Weights / Sizes / Variations",
    variationDescription:
      "Add different weights, package sizes, or available options.",
    variationNamePlaceholder: "e.g. 500g, 1kg, 5kg",
    inventoryDescription:
      "Track the available quantity of your grocery products.",
  },

  retail_general: {
    productPlaceholder: "e.g. Everyday Essentials Set",
    descriptionPlaceholder: "Describe your product...",
    variationTitle: "Product Options / Variations",
    variationDescription:
      "Add different sizes, colors, models, or other options.",
    variationNamePlaceholder: "e.g. Small, Black, Premium",
    inventoryDescription:
      "Track the available quantity of your products.",
  },

  arts_crafts_gifts: {
    productPlaceholder: "e.g. Personalized Gift Box",
    descriptionPlaceholder:
      "Describe the item, materials, customization, and details...",
    variationTitle: "Styles / Customizations / Variations",
    variationDescription:
      "Add different designs, sizes, colors, or customization options.",
    variationNamePlaceholder: "e.g. Small, Floral, Personalized",
    inventoryDescription:
      "Track the available quantity of your handmade products.",
  },

  services: {
    productPlaceholder: "e.g. Premium Photography Package",
    descriptionPlaceholder:
      "Describe the service, inclusions, and terms...",
    variationTitle: "Packages / Service Options",
    variationDescription:
      "Add different packages, service levels, or available options.",
    variationNamePlaceholder: "e.g. Basic, Standard, Premium",
    inventoryDescription:
      "Use inventory tracking when your service has limited slots or capacity.",
  },

  other: {
    productPlaceholder: "Enter your product name",
    descriptionPlaceholder: "Describe your product or offering...",
    variationTitle: "Options / Variations",
    variationDescription:
      "Add different sizes, types, packages, or other options.",
    variationNamePlaceholder: "e.g. Option 1, Option 2",
    inventoryDescription:
      "Track the available quantity of your products.",
  },
};

// ============================================
// COMPONENT
// ============================================

function NewProductPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    selectedStore,
    loading: storeLoading,
    accountPlan,
  } = useDashboardStore();

  const requestedStoreId = searchParams.get("storeId");

  const storeId =
    requestedStoreId || selectedStore?.id || "";

  const industry: StoreIndustry =
    selectedStore?.industry || "other";

  const formConfig = PRODUCT_FORM_CONFIG[industry];

  // ==========================================
  // PRODUCT PLAN LIMITS
  // ==========================================

  const productLimit =
    accountPlan === "pro"
      ? null
      : accountPlan === "starter"
        ? 100
        : 20;

  const isUnlimited = productLimit === null;

  // ==========================================
  // FORM STATES
  // ==========================================

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [productCount, setProductCount] = useState(0);
  const [loadingProductCount, setLoadingProductCount] = useState(true);

  const isProductLimitReached =
    !isUnlimited &&
    productCount >= (productLimit ?? 0);

  const remainingProducts = isUnlimited
    ? null
    : Math.max((productLimit ?? 0) - productCount, 0);

  const productUsagePercentage = isUnlimited
    ? 0
    : Math.min(
        (productCount / (productLimit ?? 1)) * 100,
        100
      );

  // ==========================================
  // PRODUCT FORM STATES
  // ==========================================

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
            categoryList.some(
              (category) => category.id === current
            )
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
  // FETCH PRODUCT COUNT
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchProductCount = async () => {
      if (storeLoading) return;

      if (!selectedStore || selectedStore.id !== storeId) {
        setProductCount(0);
        setLoadingProductCount(false);
        return;
      }

      try {
        setLoadingProductCount(true);

        const { count, error: countError } = await supabase
          .from("products")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("store_id", storeId);

        if (countError) throw countError;

        if (!cancelled) {
          setProductCount(count ?? 0);
        }
      } catch (err) {
        console.error("Failed to fetch product count:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to check product limit."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingProductCount(false);
        }
      }
    };

    void fetchProductCount();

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

    // Check product count before submission.
    if (loadingProductCount) {
      setError(
        "Please wait while we check your product limit."
      );
      return;
    }

    if (isProductLimitReached) {
      setError(
        `Product limit reached. Your ${accountPlan} plan allows ${
          productLimit
        } products per store. Upgrade your plan to add more.`
      );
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
      setError(
        "Original price should be higher than the selling price."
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
        throw new Error(
          "Product was created but its ID was not returned."
        );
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
          // Remove product if its sizes could not be saved.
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

      const errorMessage =
        err instanceof Error
          ? err.message
          : "Unable to create product.";

      if (
        errorMessage.toLowerCase().includes(
          "product limit reached"
        )
      ) {
        setError(
          `You've reached your ${accountPlan} plan limit of ${
            productLimit ?? "unlimited"
          } products for this store. Upgrade your plan to add more.`
        );

        // Refresh product count after a rejected insertion.
        const { count } = await supabase
          .from("products")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("store_id", selectedStore.id);

        if (count !== null && count !== undefined) {
          setProductCount(count);
        }
      } else {
        setError(errorMessage);
      }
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

      <div className="space-y-4">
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

        {/* ================================= */}
        {/* PRODUCT USAGE */}
        {/* ================================= */}

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-orange-50 rounded-xl flex items-center justify-center">
                <Package
                  size={21}
                  className="text-orange-500"
                />
              </div>

              <div>
                <h2 className="font-bold text-gray-900">
                  Product Usage
                </h2>

                <p className="text-xs text-gray-400 mt-1">
                  {accountPlan.charAt(0).toUpperCase() +
                    accountPlan.slice(1)}{" "}
                  Plan · {selectedStore.name}
                </p>
              </div>
            </div>

            <div className="text-right">
              {loadingProductCount ? (
                <Loader2
                  size={20}
                  className="animate-spin text-orange-500"
                />
              ) : (
                <p className="text-xl font-bold text-gray-900">
                  {productCount}
                  <span className="text-sm font-medium text-gray-400">
                    {" "}
                    / {isUnlimited ? "∞" : productLimit}
                  </span>
                </p>
              )}

              <p className="text-xs text-gray-400">
                Products
              </p>
            </div>
          </div>

          {!loadingProductCount && (
            <>
              {/* PROGRESS BAR */}

              {!isUnlimited && (
                <div className="mt-5">
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isProductLimitReached
                          ? "bg-red-500"
                          : productUsagePercentage >= 80
                            ? "bg-amber-500"
                            : "bg-orange-500"
                      }`}
                      style={{
                        width: `${productUsagePercentage}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-gray-400">
                      {productUsagePercentage.toFixed(0)}% used
                    </p>

                    <p
                      className={`text-xs font-semibold ${
                        isProductLimitReached
                          ? "text-red-500"
                          : "text-gray-500"
                      }`}
                    >
                      {remainingProducts} remaining
                    </p>
                  </div>
                </div>
              )}

              {/* PLAN STATUS */}

              {isUnlimited ? (
                <div className="mt-4 flex items-center gap-2 bg-purple-50 border border-purple-100 rounded-xl p-3">
                  <Crown
                    size={17}
                    className="text-purple-600"
                  />

                  <p className="text-xs font-medium text-purple-700">
                    Your Pro plan includes unlimited products.
                  </p>
                </div>
              ) : isProductLimitReached ? (
                <div className="mt-4 flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl p-4">
                  <AlertCircle
                    size={19}
                    className="text-red-500 shrink-0 mt-0.5"
                  />

                  <div>
                    <p className="text-sm font-bold text-red-700">
                      Product limit reached
                    </p>

                    <p className="text-xs text-red-600 mt-1">
                      Your {accountPlan} plan allows up to{" "}
                      {productLimit} products per store. Upgrade
                      your plan to add more products.
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          "/dashboard/settings/subscription"
                        )
                      }
                      className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-red-700 hover:text-red-900"
                    >
                      <Crown size={14} />
                      View Subscription Plans
                    </button>
                  </div>
                </div>
              ) : remainingProducts !== null &&
                remainingProducts <= 5 ? (
                <div className="mt-4 flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-xl p-3">
                  <AlertCircle
                    size={16}
                    className="text-amber-600"
                  />

                  <p className="text-xs font-medium text-amber-700">
                    You only have {remainingProducts} product
                    {remainingProducts === 1 ? "" : "s"} remaining
                    on your current plan.
                  </p>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 text-xs text-green-600">
                  <CheckCircle2 size={15} />
                  <span>
                    You can still add {remainingProducts} more
                    products to this store.
                  </span>
                </div>
              )}
            </>
          )}
        </section>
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
              placeholder={formConfig.productPlaceholder}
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
              placeholder={formConfig.descriptionPlaceholder}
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
              placeholder={
                "https://example.com/image-2.jpg\nhttps://example.com/image-3.jpg"
              }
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
            <h2 className="font-bold text-gray-900">
              Pricing
            </h2>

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
                {formConfig.variationTitle}
              </h3>

              <p className="text-xs text-gray-400 mt-1">
                {formConfig.variationDescription}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={sizeName}
                onChange={(event) =>
                  setSizeName(event.target.value)
                }
                placeholder={formConfig.variationNamePlaceholder}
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
            <h2 className="font-bold text-gray-900">
              Inventory
            </h2>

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

                if (!event.target.checked) {
                  setStock("");
                }
              }}
              className="mt-1 accent-orange-500"
            />

            <span>
              <span className="block text-sm font-semibold text-gray-700">
                Track inventory
              </span>

              <span className="block text-xs text-gray-400 mt-1">
                {formConfig.inventoryDescription}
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
              loadingProductCount ||
              isProductLimitReached ||
              categories.length === 0 ||
              !categoryId
            }
            className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2
                  size={17}
                  className="animate-spin"
                />
                Saving Product...
              </>
            ) : loadingProductCount ? (
              <>
                <Loader2
                  size={17}
                  className="animate-spin"
                />
                Checking Product Limit...
              </>
            ) : isProductLimitReached ? (
              <>
                <Crown size={17} />
                Product Limit Reached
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

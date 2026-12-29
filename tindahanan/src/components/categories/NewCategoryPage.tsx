
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  ArrowLeft,
  Loader2,
  Tags,
  Save,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../dashboard/DashboardStoreContext";
import type { StoreIndustry } from "../../types";

interface CategoryFormConfig {
  namePlaceholder: string;
  descriptionPlaceholder: string;
  examples: string;
}

const CATEGORY_FORM_CONFIG: Record<
  StoreIndustry,
  CategoryFormConfig
> = {
  food_beverage: {
    namePlaceholder: "e.g. Coffee, Milk Tea, Snacks",
    descriptionPlaceholder: "Describe this food or beverage category...",
    examples: "Coffee, Milk Tea, Fruit Soda, Snacks, Desserts",
  },
  fashion_apparel: {
    namePlaceholder: "e.g. Shirts, Pants, Dresses",
    descriptionPlaceholder: "Describe this clothing or fashion category...",
    examples: "Shirts, Pants, Dresses, Shoes, Accessories",
  },
  beauty_personal_care: {
    namePlaceholder: "e.g. Skincare, Makeup, Haircare",
    descriptionPlaceholder: "Describe this beauty or personal care category...",
    examples: "Skincare, Makeup, Haircare, Fragrance",
  },
  health_wellness: {
    namePlaceholder: "e.g. Supplements, Fitness, Wellness",
    descriptionPlaceholder: "Describe this health and wellness category...",
    examples: "Fitness, Wellness Products, Supplements, Equipment",
  },
  electronics_gadgets: {
    namePlaceholder: "e.g. Smartphones, Accessories, Computers",
    descriptionPlaceholder: "Describe this electronics category...",
    examples: "Smartphones, Accessories, Computers, Audio",
  },
  home_living: {
    namePlaceholder: "e.g. Furniture, Decor, Kitchenware",
    descriptionPlaceholder: "Describe this home and living category...",
    examples: "Furniture, Home Decor, Kitchenware, Lighting",
  },
  grocery_convenience: {
    namePlaceholder: "e.g. Beverages, Snacks, Household Items",
    descriptionPlaceholder: "Describe this grocery category...",
    examples: "Beverages, Snacks, Fresh Produce, Household Items",
  },
  retail_general: {
    namePlaceholder: "e.g. Essentials, Accessories, Collections",
    descriptionPlaceholder: "Describe this product category...",
    examples: "Essentials, Accessories, New Arrivals, Best Sellers",
  },
  arts_crafts_gifts: {
    namePlaceholder: "e.g. Handmade Gifts, Art, Decorations",
    descriptionPlaceholder: "Describe this creative product category...",
    examples: "Handmade Gifts, Art, Crafts, Decorations",
  },
  services: {
    namePlaceholder: "e.g. Photography, Consultation, Packages",
    descriptionPlaceholder: "Describe this service category...",
    examples: "Photography, Consultation, Packages, Maintenance",
  },
  other: {
    namePlaceholder: "e.g. General Products, Collections",
    descriptionPlaceholder: "Describe this category...",
    examples: "General Products, Collections, Other",
  },
};

const DEFAULT_CATEGORY_CONFIG = CATEGORY_FORM_CONFIG.other;

function generateSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function NewCategoryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { selectedStore, loading: storeLoading } =
    useDashboardStore();

  const requestedStoreId = searchParams.get("storeId");

  const industry: StoreIndustry =
    selectedStore?.industry || "other";

  const categoryConfig =
    CATEGORY_FORM_CONFIG[industry] || DEFAULT_CATEGORY_CONFIG;

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD NEXT SORT ORDER
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadNextSortOrder = async () => {
      if (storeLoading) return;

      if (!selectedStore) {
        setError("Please select a store first.");
        setLoading(false);
        return;
      }

      if (requestedStoreId && requestedStoreId !== selectedStore.id) {
        setError(
          "The selected store does not match the requested store."
        );
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const { data, error: fetchError } = await supabase
          .from("categories")
          .select("sort_order")
          .eq("store_id", selectedStore.id)
          .order("sort_order", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (fetchError) throw fetchError;

        if (!cancelled) {
          setSortOrder(
            data ? Number(data.sort_order) + 1 : 0
          );
        }
      } catch (err) {
        console.error("Failed to load categories:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load category information."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadNextSortOrder();

    return () => {
      cancelled = true;
    };
  }, [
    selectedStore?.id,
    storeLoading,
    requestedStoreId,
  ]);

  // ==========================================
  // HANDLE CATEGORY NAME
  // ==========================================

  const handleNameChange = (value: string) => {
    setName(value);
    setSlug(generateSlug(value));
  };

  // ==========================================
  // SAVE CATEGORY
  // ==========================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");

    if (!selectedStore) {
      setError("Please select a store first.");
      return;
    }

    if (requestedStoreId && requestedStoreId !== selectedStore.id) {
      setError(
        "The selected store does not match the requested store."
      );
      return;
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const trimmedImageUrl = imageUrl.trim();
    const generatedSlug = generateSlug(trimmedName);

    if (!trimmedName) {
      setError("Please enter a category name.");
      return;
    }

    if (trimmedName.length > 80) {
      setError("Category name cannot exceed 80 characters.");
      return;
    }

    if (!generatedSlug) {
      setError("Please enter a valid category name.");
      return;
    }

    if (trimmedDescription.length > 500) {
      setError("Description cannot exceed 500 characters.");
      return;
    }

    if (
      !Number.isInteger(sortOrder) ||
      sortOrder < 0
    ) {
      setError(
        "Display order must be a non-negative whole number."
      );
      return;
    }

    if (trimmedImageUrl) {
      try {
        const parsed = new URL(trimmedImageUrl);

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error("Invalid URL protocol.");
        }
      } catch {
        setError("Please enter a valid image URL.");
        return;
      }
    }

    try {
      setSaving(true);

      const { error: insertError } = await supabase
        .from("categories")
        .insert({
          store_id: selectedStore.id,
          name: trimmedName,
          slug: generatedSlug,
          description: trimmedDescription || null,
          image_url: trimmedImageUrl || null,
          sort_order: sortOrder,
          is_active: isActive,
        });

      if (insertError) throw insertError;

      navigate(
        `/dashboard/categories?storeId=${encodeURIComponent(
          selectedStore.id
        )}`,
        { replace: true }
      );
    } catch (err) {
      console.error("Failed to create category:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to create category."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (storeLoading || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2
          className="animate-spin text-orange-500 mb-3"
          size={28}
        />

        <p className="text-sm text-gray-500">
          Loading category form...
        </p>
      </div>
    );
  }

  // ==========================================
  // STORE VALIDATION
  // ==========================================

  if (
    !selectedStore ||
    (requestedStoreId && requestedStoreId !== selectedStore.id)
  ) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
        <p className="text-sm text-red-500 mb-5">
          {error || "Please select a store first."}
        </p>

        <Link
          to="/dashboard/categories"
          className="text-sm font-semibold text-orange-500"
        >
          Back to Categories
        </Link>
      </div>
    );
  }

  // ==========================================
  // MAIN RENDER
  // ==========================================

  return (
    <div className="max-w-3xl mx-auto space-y-7">
      {/* HEADER */}

      <div>
        <Link
          to={`/dashboard/categories?storeId=${encodeURIComponent(
            selectedStore.id
          )}`}
          className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-orange-500 mb-5"
        >
          <ArrowLeft size={15} />
          Back to Categories
        </Link>

        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center">
            <Tags size={27} />
          </div>

          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              Add Category
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Create a new category for {selectedStore.name}.
            </p>
          </div>
        </div>
      </div>

      {/* FORM */}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-8 space-y-6">
          <div>
            <h2 className="font-bold text-gray-900">
              Category Information
            </h2>

            <p className="text-sm text-gray-400 mt-1">
              Create a category to organize your store's products or offerings.
            </p>
          </div>

          {/* NAME */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Category Name *
            </label>

            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(event) =>
                handleNameChange(event.target.value)
              }
              placeholder={categoryConfig.namePlaceholder}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />

            <p className="text-xs text-gray-400 mt-2">
              Suggested categories: {categoryConfig.examples}
            </p>
          </div>

          {/* SLUG */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Category Slug
            </label>

            <input
              type="text"
              value={slug}
              readOnly
              placeholder="category-slug"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-500 outline-none text-sm"
            />

            <p className="text-xs text-gray-400 mt-2">
              Automatically generated from the category name.
            </p>
          </div>

          {/* DESCRIPTION */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Description
            </label>

            <textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              rows={4}
              maxLength={500}
              placeholder={categoryConfig.descriptionPlaceholder}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm resize-y"
            />
          </div>

          {/* IMAGE */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Category Image URL
            </label>

            <input
              type="url"
              value={imageUrl}
              onChange={(event) =>
                setImageUrl(event.target.value)
              }
              placeholder="https://example.com/category-image.jpg"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />

            {imageUrl.trim() && (
              <div className="mt-3">
                <p className="text-xs text-gray-400 mb-2">
                  Image Preview
                </p>

                <img
                  src={imageUrl}
                  alt="Category preview"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                  onLoad={(event) => {
                    event.currentTarget.style.display = "block";
                  }}
                  className="w-28 h-28 rounded-xl object-cover border border-gray-100"
                />
              </div>
            )}
          </div>

          {/* SORT ORDER */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Display Order
            </label>

            <input
              type="number"
              min={0}
              step={1}
              value={sortOrder}
              onChange={(event) => {
                const value = event.target.value;

                setSortOrder(
                  value === ""
                    ? 0
                    : Math.max(0, Number(value))
                );
              }}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />

            <p className="text-xs text-gray-400 mt-2">
              Lower numbers appear first.
            </p>
          </div>

          {/* STATUS */}

          <div className="flex items-center justify-between gap-4 p-4 bg-gray-50 rounded-xl">
            <div>
              <p className="text-sm font-semibold text-gray-800">
                Active Category
              </p>

              <p className="text-xs text-gray-400 mt-1">
                Allow this category to appear in your storefront.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-label="Active Category"
              aria-checked={isActive}
              onClick={() =>
                setIsActive((current) => !current)
              }
              className={`relative w-12 h-6 rounded-full transition-colors ${
                isActive ? "bg-orange-500" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  isActive ? "translate-x-7" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </section>

        {/* ERROR */}

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        {/* ACTIONS */}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <Link
            to={`/dashboard/categories?storeId=${encodeURIComponent(
              selectedStore.id
            )}`}
            className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold text-center hover:bg-gray-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Saving Category...
              </>
            ) : (
              <>
                <Save size={17} />
                Save Category
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default NewCategoryPage;

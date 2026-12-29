
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { ArrowLeft, Loader2, Save, Tags } from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../dashboard/DashboardStoreContext";

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

type CategoryIndustry = {
  examples: string;
  description: string;
};

const INDUSTRY_CATEGORY_SETTINGS: Record<string, CategoryIndustry> = {
  food_beverage: {
    examples: "e.g. Coffee, Milk Tea, Snacks, Meals",
    description: "Group your food, drinks, and menu items into categories.",
  },
  fashion_apparel: {
    examples: "e.g. Tops, Bottoms, Dresses, Accessories",
    description: "Organize your clothing, apparel, and fashion collections.",
  },
  beauty_personal_care: {
    examples: "e.g. Skincare, Makeup, Hair Care, Fragrances",
    description: "Organize your beauty and personal care products.",
  },
  health_wellness: {
    examples: "e.g. Vitamins, Supplements, Fitness, Wellness",
    description: "Group your health and wellness products or offerings.",
  },
  electronics_gadgets: {
    examples: "e.g. Smartphones, Accessories, Audio, Computers",
    description: "Organize your electronics, gadgets, and accessories.",
  },
  home_living: {
    examples: "e.g. Furniture, Kitchenware, Decorations, Lighting",
    description: "Organize your home, furniture, and lifestyle products.",
  },
  grocery_convenience: {
    examples: "e.g. Beverages, Snacks, Dairy, Household Essentials",
    description: "Group your grocery and everyday convenience products.",
  },
  retail_general: {
    examples: "e.g. New Arrivals, Best Sellers, Accessories",
    description: "Organize your products into easy-to-browse collections.",
  },
  arts_crafts_gifts: {
    examples: "e.g. Handmade Items, Gift Sets, Art Prints, Crafts",
    description: "Organize your handmade products, crafts, and gifts.",
  },
  services: {
    examples: "e.g. Basic Services, Premium Packages, Consultations",
    description: "Group your services, packages, and available offerings.",
  },
  other: {
    examples: "e.g. General, Featured, New Arrivals",
    description: "Organize your products or offerings into categories.",
  },
};

const DEFAULT_CATEGORY_SETTINGS: CategoryIndustry = {
  examples: "e.g. General, Featured, New Arrivals",
  description: "Organize your products or offerings into categories.",
};

function EditCategoryPage() {
  const navigate = useNavigate();
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();

  const { selectedStore, loading: storeLoading } =
    useDashboardStore();

  const requestedStoreId = searchParams.get("storeId");
  const storeId = requestedStoreId || selectedStore?.id || "";

  const industrySettings =
    INDUSTRY_CATEGORY_SETTINGS[selectedStore?.industry || ""] ||
    DEFAULT_CATEGORY_SETTINGS;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchCategory = async () => {
      if (storeLoading) return;

      if (!selectedStore || selectedStore.id !== storeId || !categoryId) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        setNotFound(false);

        const { data, error: fetchError } = await supabase
          .from("categories")
          .select(
            "id, store_id, name, description, image_url, sort_order, is_active"
          )
          .eq("id", categoryId)
          .eq("store_id", selectedStore.id)
          .maybeSingle();

        if (fetchError) throw fetchError;

        if (!data) {
          if (!cancelled) setNotFound(true);
          return;
        }

        if (cancelled) return;

        setName(data.name || "");
        setDescription(data.description || "");
        setImageUrl(data.image_url || "");
        setSortOrder(String(data.sort_order ?? 0));
        setIsActive(data.is_active ?? true);
      } catch (err) {
        console.error("Failed to load category:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load category."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchCategory();

    return () => {
      cancelled = true;
    };
  }, [categoryId, storeId, selectedStore?.id, storeLoading]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedStore || selectedStore.id !== storeId) {
      setError("Please select the correct store.");
      return;
    }

    if (!categoryId) {
      setError("Category ID is missing.");
      return;
    }

    const trimmedName = name.trim();
    const trimmedImageUrl = imageUrl.trim();

    if (!trimmedName) {
      setError("Category name is required.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Category name cannot exceed 100 characters.");
      return;
    }

    if (
      sortOrder.trim() === "" ||
      !Number.isInteger(Number(sortOrder)) ||
      Number(sortOrder) < 0
    ) {
      setError("Sort order must be a non-negative whole number.");
      return;
    }

    if (trimmedImageUrl) {
      try {
        const parsed = new URL(trimmedImageUrl);

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error("Invalid URL protocol");
        }
      } catch {
        setError("Please enter a valid image URL.");
        return;
      }
    }

    try {
      setSaving(true);

      const { data, error: updateError } = await supabase
        .from("categories")
        .update({
          name: trimmedName,
          slug: createSlug(trimmedName),
          description: description.trim() || null,
          image_url: trimmedImageUrl || null,
          sort_order: Number(sortOrder),
          is_active: isActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", categoryId)
        .eq("store_id", selectedStore.id)
        .select("id");

      if (updateError) throw updateError;

      if (!data || data.length === 0) {
        throw new Error(
          "Category was not updated. Check your permissions or whether it still exists."
        );
      }

      setSuccess("Category updated successfully!");

      setTimeout(() => {
        navigate(
          `/dashboard/categories?storeId=${encodeURIComponent(
            selectedStore.id
          )}`,
          { replace: true }
        );
      }, 700);
    } catch (err) {
      console.error("Failed to update category:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update category."
      );
    } finally {
      setSaving(false);
    }
  };

  const backToCategories = () => {
    navigate(
      `/dashboard/categories?storeId=${encodeURIComponent(storeId)}`
    );
  };

  if (storeLoading || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2
          size={28}
          className="animate-spin text-orange-500 mb-3"
        />
        <p className="text-sm text-gray-500">
          Loading category...
        </p>
      </div>
    );
  }

  if (!selectedStore || selectedStore.id !== storeId || notFound) {
    return (
      <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
        <Tags size={36} className="mx-auto text-gray-300 mb-3" />

        <h2 className="font-bold text-gray-800">
          Category not found
        </h2>

        <p className="text-sm text-gray-400 mt-2">
          This category does not belong to the selected store or no longer exists.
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

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <button
          type="button"
          onClick={backToCategories}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-orange-500 mb-5"
        >
          <ArrowLeft size={16} />
          Back to Categories
        </button>

        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          Edit Category
        </h1>

        <p className="text-sm text-gray-500 mt-1">
          Update the category details for {selectedStore.name}.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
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

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-bold text-gray-900">
              Category Information
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              {industrySettings.description}
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Category Name *
            </label>

            <input
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={industrySettings.examples}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Category Slug
            </label>

            <input
              readOnly
              value={createSlug(name)}
              className="w-full px-4 py-3 border border-gray-100 bg-gray-50 rounded-xl text-sm text-gray-500"
            />

            <p className="text-xs text-gray-400 mt-2">
              Automatically generated from the category name.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Description
            </label>

            <textarea
              rows={4}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe this category..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm resize-y"
            />
          </div>
        </section>

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-bold text-gray-900">
              Category Image
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Add an image to help customers recognize this category.
            </p>
          </div>

          <input
            type="url"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            placeholder="https://example.com/category.jpg"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
          />

          {imageUrl.trim() && (
            <img
              src={imageUrl}
              alt="Category preview"
              className="w-36 h-36 rounded-xl object-cover border border-gray-100"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
              onLoad={(event) => {
                event.currentTarget.style.display = "block";
              }}
            />
          )}
        </section>

        <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7 space-y-5">
          <div>
            <h2 className="font-bold text-gray-900">
              Display Settings
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Control the category's visibility and display order.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Sort Order
            </label>

            <input
              type="number"
              min="0"
              step="1"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />

            <p className="text-xs text-gray-400 mt-2">
              Lower numbers appear first.
            </p>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="accent-orange-500"
            />

            <span>
              <span className="block text-sm font-semibold text-gray-700">
                Active Category
              </span>
              <span className="block text-xs text-gray-400 mt-1">
                Active categories can be selected when creating products.
              </span>
            </span>
          </label>
        </section>

        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={backToCategories}
            className="px-6 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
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

export default EditCategoryPage;

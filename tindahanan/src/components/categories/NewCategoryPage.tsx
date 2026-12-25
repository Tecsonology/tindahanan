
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

function NewCategoryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { selectedStore, loading: storeLoading } =
    useDashboardStore();

  const storeId = searchParams.get("storeId");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // GENERATE SLUG
  // ==========================================

  const generateSlug = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  // ==========================================
  // LOAD NEXT SORT ORDER
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadNextSortOrder = async () => {
      if (storeLoading) return;

      if (!selectedStore) {
        setError("Please select a store first.");
        return;
      }

      if (storeId && storeId !== selectedStore.id) {
        setError("The selected store does not match the requested store.");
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
  }, [selectedStore?.id, storeLoading, storeId]);

  // ==========================================
  // SAVE CATEGORY
  // ==========================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedStore) {
      setError("Please select a store first.");
      return;
    }

    if (storeId && storeId !== selectedStore.id) {
      setError("The selected store does not match the requested store.");
      return;
    }

    const trimmedName = name.trim();
    const generatedSlug = generateSlug(trimmedName);

    if (!trimmedName) {
      setError("Please enter a category name.");
      return;
    }

    if (!generatedSlug) {
      setError("Please enter a valid category name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const { error: insertError } = await supabase
        .from("categories")
        .insert({
          store_id: selectedStore.id,
          name: trimmedName,
          slug: generatedSlug,
          description: description.trim() || null,
          image_url: imageUrl.trim() || null,
          sort_order: Math.max(0, sortOrder),
          is_active: isActive,
        });

      if (insertError) throw insertError;

      navigate(
        `/dashboard/categories?storeId=${encodeURIComponent(
          selectedStore.id
        )}`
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
        <Loader2 className="animate-spin text-orange-500 mb-3" size={28} />
        <p className="text-sm text-gray-500">
          Loading category form...
        </p>
      </div>
    );
  }

  if (!selectedStore || (storeId && storeId !== selectedStore.id)) {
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
        <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-8 space-y-6">
          <div>
            <h2 className="font-bold text-gray-900">
              Category Information
            </h2>

            <p className="text-sm text-gray-400 mt-1">
              Enter the basic details of your category.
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
              onChange={(event) => {
                setName(event.target.value);
                setSlug(generateSlug(event.target.value));
              }}
              placeholder="e.g. Milk Tea, Snacks, Desserts"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
            />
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
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Write a short description about this category..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm resize-none"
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
              onChange={(event) => setImageUrl(event.target.value)}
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
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(
                  Math.max(0, Number(event.target.value) || 0)
                )
              }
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
              aria-checked={isActive}
              onClick={() => setIsActive((current) => !current)}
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
        </div>

        {/* ERROR */}

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">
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

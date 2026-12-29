import { useEffect, useState, type FormEvent } from "react";
import {
  Store,
  Palette,
  MapPin,
  Phone,
  Truck,
  CreditCard,
  Save,
  RefreshCw,
  ExternalLink,
  BriefcaseBusiness,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../dashboard/DashboardStoreContext";
import type { StorePayment, StoreIndustry } from "../../types";

interface StoreFormData {
  name: string;
  slug: string;
  industry: StoreIndustry;
  tagline: string;
  description: string;
  logo: string;
  cover_image: string;
  brand_color: string;
  secondary_color: string;
  messenger_url: string;
  contact_number: string;
  email: string;
  address: string;
  barangay: string;
  city: string;
  google_maps_url: string;
  owner_name: string;
  owner_phone: string;
  owner_email: string;
  delivery_methods: string[];
  delivery_fee: number;
  delivery_note: string;
  payment_methods: StorePayment["method"][];
}

const emptyForm: StoreFormData = {
  name: "",
  slug: "",
  industry: "food_beverage",
  tagline: "",
  description: "",
  logo: "",
  cover_image: "",
  brand_color: "#0d4d2e",
  secondary_color: "#c61818",
  messenger_url: "",
  contact_number: "",
  email: "",
  address: "",
  barangay: "",
  city: "",
  google_maps_url: "",
  owner_name: "",
  owner_phone: "",
  owner_email: "",
  delivery_methods: ["pickup"],
  delivery_fee: 0,
  delivery_note: "",
  payment_methods: ["cash"],
};

const industryOptions: {
  value: StoreIndustry;
  label: string;
  description: string;
}[] = [
  {
    value: "food_beverage",
    label: "Food & Beverage",
    description: "Restaurants, cafés, milk tea shops, bakeries, and food businesses.",
  },
  {
    value: "fashion_apparel",
    label: "Fashion & Apparel",
    description: "Clothing, shoes, bags, accessories, and apparel stores.",
  },
  {
    value: "beauty_personal_care",
    label: "Beauty & Personal Care",
    description: "Skincare, cosmetics, haircare, and personal care products.",
  },
  {
    value: "health_wellness",
    label: "Health & Wellness",
    description: "Wellness products, fitness items, and health-related retail.",
  },
  {
    value: "electronics_gadgets",
    label: "Electronics & Gadgets",
    description: "Phones, computers, accessories, and electronic devices.",
  },
  {
    value: "home_living",
    label: "Home & Living",
    description: "Furniture, home décor, kitchenware, and household products.",
  },
  {
    value: "grocery_convenience",
    label: "Grocery & Convenience",
    description: "Groceries, household essentials, and everyday necessities.",
  },
  {
    value: "retail_general",
    label: "General Retail",
    description: "A variety of physical products across different categories.",
  },
  {
    value: "arts_crafts_gifts",
    label: "Arts, Crafts & Gifts",
    description: "Handmade products, crafts, souvenirs, and gift items.",
  },
  {
    value: "services",
    label: "Services",
    description: "Appointments, service offerings, and service packages.",
  },
  {
    value: "other",
    label: "Other",
    description: "A business that does not fit the listed industries.",
  },
];

const deliveryOptions = [
  { value: "pickup", label: "Store Pickup" },
  { value: "delivery", label: "Delivery" },
  { value: "rider", label: "Rider" },
  { value: "grab", label: "Grab" },
  { value: "lalamove", label: "Lalamove" },
];

const paymentOptions = [
  { value: "cash", label: "Cash" },
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank", label: "Bank Transfer" },
  { value: "cod", label: "Cash on Delivery" },
] as const;

function MyStoreSection() {
  const { selectedStore, loading: storeLoading } = useDashboardStore();

  const [form, setForm] = useState<StoreFormData>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // FETCH SELECTED STORE
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchStore = async () => {
      if (storeLoading) return;

      if (!selectedStore) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        setSuccess("");

        const { data, error: fetchError } = await supabase
          .from("stores")
          .select("*")
          .eq("id", selectedStore.id)
          .single();

        if (fetchError) throw fetchError;

        if (cancelled) return;

        setForm({
          name: data.name || "",
          slug: data.slug || "",
          industry: (data.industry || "other") as StoreIndustry,
          tagline: data.tagline || "",
          description: data.description || "",
          logo: data.logo || "",
          cover_image: data.cover_image || "",
          brand_color: data.brand_color || "#0d4d2e",
          secondary_color: data.secondary_color || "#c61818",
          messenger_url: data.messenger_url || "",
          contact_number: data.contact_number || "",
          email: data.email || "",
          address: data.address || "",
          barangay: data.barangay || "",
          city: data.city || "",
          google_maps_url: data.google_maps_url || "",
          owner_name: data.owner_name || "",
          owner_phone: data.owner_phone || "",
          owner_email: data.owner_email || "",
          delivery_methods: data.delivery_methods || [],
          delivery_fee: Number(data.delivery_fee || 0),
          delivery_note: data.delivery_note || "",
          payment_methods: data.payment_methods || [],
        });
      } catch (err) {
        console.error("Failed to load store:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load store information."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchStore();

    return () => {
      cancelled = true;
    };
  }, [selectedStore?.id, storeLoading]);

  // ==========================================
  // FORM HELPERS
  // ==========================================

  const updateField = <K extends keyof StoreFormData>(
    field: K,
    value: StoreFormData[K]
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setSuccess("");
  };

  const toggleArrayValue = (
    field: "delivery_methods" | "payment_methods",
    value: string
  ) => {
    setForm((current) => {
      const currentValues = current[field];

      return {
        ...current,
        [field]: currentValues.includes(value as never)
          ? currentValues.filter((item) => item !== value)
          : [...currentValues, value] as never,
      };
    });

    setSuccess("");
  };

  const generateSlug = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  // ==========================================
  // SAVE STORE
  // ==========================================

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedStore) return;

    if (!form.name.trim()) {
      setError("Store name is required.");
      return;
    }

    const normalizedSlug = generateSlug(form.slug);

    if (!normalizedSlug) {
      setError("Enter a valid store URL slug using letters or numbers.");
      return;
    }

    if (form.delivery_methods.length === 0) {
      setError("Select at least one delivery method.");
      return;
    }

    if (form.payment_methods.length === 0) {
      setError("Select at least one payment method.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const { data, error: updateError } = await supabase
        .from("stores")
        .update({
          name: form.name.trim(),
          slug: normalizedSlug,
          industry: form.industry,
          tagline: form.tagline.trim() || null,
          description: form.description.trim() || null,
          logo: form.logo.trim() || null,
          cover_image: form.cover_image.trim() || null,
          brand_color: form.brand_color,
          secondary_color: form.secondary_color,
          messenger_url: form.messenger_url.trim() || null,
          contact_number: form.contact_number.trim() || null,
          email: form.email.trim() || null,
          address: form.address.trim() || null,
          barangay: form.barangay.trim() || null,
          city: form.city.trim() || null,
          google_maps_url: form.google_maps_url.trim() || null,
          owner_name: form.owner_name.trim() || null,
          owner_phone: form.owner_phone.trim() || null,
          owner_email: form.owner_email.trim() || null,
          delivery_methods: form.delivery_methods,
          delivery_fee: Math.max(0, Number(form.delivery_fee) || 0),
          delivery_note: form.delivery_note.trim() || null,
          payment_methods: form.payment_methods,
        })
        .eq("id", selectedStore.id)
        .select("id")
        .single();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error("Store information was not updated.");
      }

      setForm((current) => ({
        ...current,
        slug: normalizedSlug,
      }));

      setSuccess("Your store information has been saved successfully.");
    } catch (err) {
      console.error("Failed to save store:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save store information."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // REUSABLE INPUT
  // ==========================================

  const inputClass =
    "w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-50 text-sm transition-colors";

  const renderInput = (
    label: string,
    field: keyof StoreFormData,
    placeholder = "",
    type = "text"
  ) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>

      <input
        type={type}
        value={String(form[field] ?? "")}
        onChange={(event) =>
          updateField(
            field as keyof StoreFormData,
            (type === "number"
              ? Number(event.target.value)
              : event.target.value) as never
          )
        }
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );

  const sectionHeading = (
    icon: React.ReactNode,
    title: string,
    description: string
  ) => (
    <div className="flex items-start gap-3 mb-6">
      <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
        {icon}
      </div>

      <div>
        <h2 className="font-bold text-gray-900">{title}</h2>
        <p className="text-xs text-gray-400 mt-1">{description}</p>
      </div>
    </div>
  );

  // ==========================================
  // LOADING / EMPTY
  // ==========================================

  if (storeLoading || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <RefreshCw className="animate-spin text-orange-500 mb-3" size={28} />
        <p className="text-sm text-gray-500">Loading store information...</p>
      </div>
    );
  }

  if (!selectedStore) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl">
        <Store size={32} className="mx-auto text-orange-400 mb-3" />
        <h3 className="font-semibold text-gray-800">No store selected</h3>
        <p className="text-sm text-gray-400 mt-2">
          Select a store to manage its information.
        </p>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* BASIC INFORMATION */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        {sectionHeading(
          <Store size={20} />,
          "Basic Information",
          "Your store's name, industry, and public identity."
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {renderInput("Store Name *", "name", "Enter your store name")}

          {renderInput("Store URL Slug *", "slug", "your-store-name")}

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Store Industry *
            </label>

            <div className="relative">
              <BriefcaseBusiness
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />

              <select
                value={form.industry}
                onChange={(event) =>
                  updateField("industry", event.target.value as StoreIndustry)
                }
                className={`${inputClass} pl-11 bg-white`}
                required
              >
                {industryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-xs text-gray-400 mt-2">
              {industryOptions.find((option) => option.value === form.industry)
                ?.description ||
                "Choose the industry that best describes your business."}
            </p>
            <p className="text-xs text-orange-600 mt-2">
              Changing your industry may affect the category and product
              terminology shown in your dashboard. Your existing products and
              categories will not be deleted.
            </p>
          </div>

          <div className="md:col-span-2">
            {renderInput("Tagline", "tagline", "A short description of your store")}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Store Description
            </label>

            <textarea
              rows={4}
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Tell customers about your store..."
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-orange-50 p-4">
          <p className="text-xs text-orange-700">Your public store URL:</p>

          <a
            href={`/t/${generateSlug(form.slug)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600 mt-1 break-all"
          >
            {window.location.origin}/t/{generateSlug(form.slug)}
            <ExternalLink size={14} />
          </a>
        </div>
      </section>

      {/* STORE APPEARANCE */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        {sectionHeading(
          <Palette size={20} />,
          "Store Appearance",
          "Customize your storefront's images and colors."
        )}

        <div className="space-y-5">
          {renderInput("Logo Image URL", "logo", "https://example.com/logo.png")}
          {renderInput("Cover Image URL", "cover_image", "https://example.com/cover.jpg")}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Primary Brand Color
              </label>

              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.brand_color}
                  onChange={(event) =>
                    updateField("brand_color", event.target.value)
                  }
                  className="w-14 h-12 rounded-lg border border-gray-200 cursor-pointer"
                />

                <input
                  value={form.brand_color}
                  onChange={(event) =>
                    updateField("brand_color", event.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Secondary Brand Color
              </label>

              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.secondary_color}
                  onChange={(event) =>
                    updateField("secondary_color", event.target.value)
                  }
                  className="w-14 h-12 rounded-lg border border-gray-200 cursor-pointer"
                />

                <input
                  value={form.secondary_color}
                  onChange={(event) =>
                    updateField("secondary_color", event.target.value)
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT INFORMATION */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        {sectionHeading(
          <Phone size={20} />,
          "Contact Information",
          "How customers and visitors can reach your store."
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {renderInput("Messenger URL", "messenger_url", "https://m.me/yourpage")}
          {renderInput("Store Contact Number", "contact_number", "09XXXXXXXXX")}
          {renderInput("Store Email", "email", "store@example.com", "email")}
          {renderInput("Owner Name", "owner_name", "Full name")}
          {renderInput("Owner Phone", "owner_phone", "09XXXXXXXXX")}
          {renderInput("Owner Email", "owner_email", "owner@example.com", "email")}
        </div>
      </section>

      {/* ADDRESS */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        {sectionHeading(
          <MapPin size={20} />,
          "Store Address",
          "Your store's physical location."
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            {renderInput("Street Address", "address", "House number, street, building")}
          </div>

          {renderInput("Barangay", "barangay", "Barangay name")}
          {renderInput("City", "city", "City or municipality")}

          <div className="md:col-span-2">
            {renderInput("Google Maps URL", "google_maps_url", "https://maps.google.com/...")}
          </div>
        </div>
      </section>

      {/* DELIVERY SETTINGS */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        {sectionHeading(
          <Truck size={20} />,
          "Delivery Settings",
          "Choose how customers can receive their orders."
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {deliveryOptions.map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-orange-300 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={form.delivery_methods.includes(option.value)}
                onChange={() =>
                  toggleArrayValue("delivery_methods", option.value)
                }
                className="accent-orange-500 w-4 h-4"
              />

              <span className="text-sm font-medium text-gray-700">
                {option.label}
              </span>
            </label>
          ))}
        </div>

        <div className="mt-5 max-w-sm">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Delivery Fee (₱)
          </label>

          <input
            type="number"
            min="0"
            step="0.01"
            value={form.delivery_fee}
            onChange={(event) =>
              updateField("delivery_fee", Number(event.target.value))
            }
            className={inputClass}
          />
        </div>

        <div className="mt-5">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Delivery Notes
          </label>

          <textarea
            rows={3}
            value={form.delivery_note}
            onChange={(event) =>
              updateField("delivery_note", event.target.value)
            }
            placeholder="Additional delivery instructions..."
            className={inputClass}
          />
        </div>
      </section>

      {/* PAYMENT SETTINGS */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        {sectionHeading(
          <CreditCard size={20} />,
          "Payment Settings",
          "Select the payment methods accepted by your store."
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {paymentOptions.map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-orange-300 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={form.payment_methods.includes(option.value)}
                onChange={() =>
                  toggleArrayValue("payment_methods", option.value)
                }
                className="accent-orange-500 w-4 h-4"
              />

              <span className="text-sm font-medium text-gray-700">
                {option.label}
              </span>
            </label>
          ))}
        </div>

        <p className="text-xs text-gray-400 mt-4">
          Your existing payment account details are preserved. We'll add
          editable payment account details in the next step.
        </p>
      </section>

      {/* SAVE */}
      <div className="sticky bottom-4 z-10 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold shadow-lg shadow-orange-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <RefreshCw size={17} className="animate-spin" />
              Saving Changes...
            </>
          ) : (
            <>
              <Save size={17} />
              Save Store Changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export default MyStoreSection;

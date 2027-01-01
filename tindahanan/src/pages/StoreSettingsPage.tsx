
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import {
  ArrowLeft,
  Loader2,
  Save,
  Store as StoreIcon,
  Palette,
  MessageCircle,
  MapPin,
  Clock,
  Truck,
  Wallet,
  User,
  Image as ImageIcon,
  Check,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useDashboardStore } from "../components/dashboard/DashboardStoreContext";

import {
  STORE_INDUSTRIES,
  type StoreIndustry,
  type StoreContact,
  type StorePayment,
  type DeliveryMethod,
  type OrderChannel,
  type StoreStatus,
  type StorefrontTemplate,
} from "../types";

const DELIVERY_OPTIONS: { value: DeliveryMethod; label: string }[] = [
  { value: "pickup", label: "Pickup" },
  { value: "grab", label: "Grab" },
  { value: "lalamove", label: "Lalamove" },
  { value: "rider", label: "Own Rider" },
  { value: "delivery", label: "Other Delivery" },
];

const PAYMENT_OPTIONS: {
  value: StorePayment["method"];
  label: string;
}[] = [
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank", label: "Bank Transfer" },
  { value: "cod", label: "Cash on Delivery" },
  { value: "cash", label: "Cash" },
];

const CONTACT_OPTIONS: {
  value: OrderChannel;
  label: string;
}[] = [
  { value: "messenger", label: "Messenger" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "phone", label: "Phone Call" },
];

type StoreSettingsForm = {
  name: string;
  slug: string;
  industry: StoreIndustry;
  tagline: string;
  description: string;

  logo: string;
  coverImage: string;
  color: string;
  secondaryColor: string;

  contacts: StoreContact[];
  messengerUrl: string;

  address: string;
  barangay: string;
  city: string;
  googleMapsUrl: string;

  openTime: string;
  closeTime: string;
  openDays: string[];

  deliveryMethods: DeliveryMethod[];
  deliveryFee: string;
  deliveryNote: string;

  payments: StorePayment[];

  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;

  status: StoreStatus;
};

const DEFAULT_FORM: StoreSettingsForm = {
  name: "",
  slug: "",
  industry: "food_beverage",
  tagline: "",
  description: "",

  logo: "",
  coverImage: "",
  color: "#0d4d2e",
  secondaryColor: "#c61818",

  contacts: [],
  messengerUrl: "",

  address: "",
  barangay: "",
  city: "",
  googleMapsUrl: "",

  openTime: "",
  closeTime: "",
  openDays: [],

  deliveryMethods: ["pickup"],
  deliveryFee: "",
  deliveryNote: "",

  payments: [{ method: "cash" }],

  ownerName: "",
  ownerPhone: "",
  ownerEmail: "",

  status: "active",
};

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getFormFromDatabase(row: Record<string, any>): StoreSettingsForm {
  const hours = row.hours ?? {};

  const contacts: StoreContact[] = Array.isArray(row.contacts)
    ? row.contacts
    : [];

  const payments: StorePayment[] = Array.isArray(row.payments)
    ? row.payments
    : [];

  const paymentMethods: StorePayment["method"][] =
    Array.isArray(row.payment_methods)
      ? row.payment_methods
      : payments.map((payment) => payment.method);

  const existingPayments = paymentMethods.map((method) => {
    const existing = payments.find(
      (payment) => payment.method === method
    );

    return existing ?? { method };
  });

  const databaseStatus = row.status;

  let status: StoreStatus = "active";

  if (databaseStatus === "inactive") {
    status = "paused";
  } else if (databaseStatus === "suspended") {
    status = "suspended";
  }

  return {
    name: row.name ?? "",
    slug: row.slug ?? "",
    industry: row.industry ?? "other",
    tagline: row.tagline ?? "",
    description: row.description ?? "",

    logo: row.logo ?? "",
    coverImage: row.cover_image ?? "",
    color: row.brand_color ?? "#0d4d2e",
    secondaryColor: row.secondary_color ?? "#c61818",

    contacts,
    messengerUrl: row.messenger_url ?? "",

    address: row.address ?? "",
    barangay: row.barangay ?? "",
    city: row.city ?? "",
    googleMapsUrl: row.google_maps_url ?? "",

    openTime: hours.open ?? "",
    closeTime: hours.close ?? "",
    openDays: hours.days ?? [],

    deliveryMethods: row.delivery_methods ?? ["pickup"],
    deliveryFee:
      row.delivery_fee !== null && row.delivery_fee !== undefined
        ? String(row.delivery_fee)
        : "",
    deliveryNote: row.delivery_note ?? "",

    payments: existingPayments,

    ownerName: row.owner_name ?? "",
    ownerPhone: row.owner_phone ?? "",
    ownerEmail: row.owner_email ?? "",

    status,
  };
}

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-700 shrink-0">
        <Icon size={18} />
      </div>

      <div>
        <h2 className="font-bold text-stone-900">{title}</h2>
        <p className="text-xs text-stone-500 mt-1">{description}</p>
      </div>
    </div>
  );
}


const STOREFRONT_TEMPLATES: {
  value: StorefrontTemplate;
  name: string;
  description: string;
  mood: string;
  colors: [string, string, string];
}[] = [
  {
    value: "bistro",
    name: "Bistro",
    description: "Warm, inviting layout for food and beverage stores.",
    mood: "Warm dining",
    colors: ["#173f32", "#e8b66b", "#f7f0e5"],
  },
  {
    value: "boutique",
    name: "Boutique",
    description: "Editorial styling with generous space and refined type.",
    mood: "Editorial",
    colors: ["#292421", "#c6a58a", "#f5f0e9"],
  },
  {
    value: "beauty",
    name: "Beauty",
    description: "Soft, elegant presentation for beauty and wellness brands.",
    mood: "Soft elegance",
    colors: ["#8f6875", "#e8cbd0", "#fff7f5"],
  },
  {
    value: "tech",
    name: "Tech",
    description: "Bold, dark and modern product-focused storefront.",
    mood: "Dark modern",
    colors: ["#111827", "#38bdf8", "#e5edf5"],
  },
  {
    value: "market",
    name: "Market",
    description: "Fresh, bright product grid for everyday shopping.",
    mood: "Fresh market",
    colors: ["#315c3b", "#b6cf8e", "#f4f7ed"],
  },
  {
    value: "living",
    name: "Living",
    description: "Natural minimal styling for home and lifestyle brands.",
    mood: "Natural minimal",
    colors: ["#766b55", "#c9bda5", "#f4f1e9"],
  },
];

type StorefrontTemplatePickerProps = {
  store: {
    id: string;
    name: string;
    slug: string;
    logo?: string | null;
    storefront_template?: StorefrontTemplate | null;
  };
  onApplied?: (template: StorefrontTemplate) => void | Promise<void>;
};

function StorefrontTemplatePicker({
  store,
  onApplied,
}: StorefrontTemplatePickerProps) {
  const initialTemplate = store.storefront_template ?? "bistro";
  const [savedTemplate, setSavedTemplate] =
    useState<StorefrontTemplate>(initialTemplate);
  const [previewTemplate, setPreviewTemplate] =
    useState<StorefrontTemplate>(initialTemplate);
  const [products, setProducts] = useState<
    { name: string; price: number | string; image_url?: string | null }[]
  >([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateError, setTemplateError] = useState("");
  const [templateSuccess, setTemplateSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPreviewProducts() {
      setLoadingProducts(true);
      const { data, error } = await supabase
        .from("products")
        .select("name, price, image_url")
        .eq("store_id", store.id)
        .neq("status", "hidden")
        .order("sort_order", { ascending: true })
        .limit(3);

      if (!active) return;
      if (error) {
        console.warn("Unable to load storefront preview products:", error);
      }
      setProducts((data ?? []) as typeof products);
      setLoadingProducts(false);
    }

    void loadPreviewProducts();
    return () => {
      active = false;
    };
  }, [store.id]);

  useEffect(() => {
    const current = store.storefront_template ?? "bistro";
    setSavedTemplate(current);
    setPreviewTemplate(current);
  }, [store.id, store.storefront_template]);

  const selected = STOREFRONT_TEMPLATES.find(
    (template) => template.value === previewTemplate
  ) ?? STOREFRONT_TEMPLATES[0];

  async function applyTemplate() {
    if (savingTemplate || previewTemplate === savedTemplate) return;

    setSavingTemplate(true);
    setTemplateError("");
    setTemplateSuccess("");

    try {
      const { error } = await supabase
        .from("stores")
        .update({ storefront_template: previewTemplate })
        .eq("id", store.id);

      if (error) throw error;

      setSavedTemplate(previewTemplate);
      setTemplateSuccess(`${selected.name} template applied successfully.`);
      await onApplied?.(previewTemplate);
    } catch (err) {
      console.error("Apply storefront template error:", err);
      setTemplateError(
        err instanceof Error ? err.message : "Unable to apply this template."
      );
    } finally {
      setSavingTemplate(false);
    }
  }

  return (
    <section className="bg-white rounded-2xl border border-stone-200/80 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-700 shrink-0">
          <Sparkles size={18} />
        </div>
        <div>
          <h2 className="font-bold text-stone-900">Storefront Template</h2>
          <p className="text-xs text-stone-500 mt-1">
            Choose a visual style for your public store. Every template works
            with every industry, and you can preview it before applying.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {STOREFRONT_TEMPLATES.map((template) => {
          const active = previewTemplate === template.value;
          const applied = savedTemplate === template.value;

          return (
            <button
              key={template.value}
              type="button"
              onClick={() => {
                setPreviewTemplate(template.value);
                setTemplateError("");
                setTemplateSuccess("");
              }}
              aria-pressed={active}
              className={`text-left rounded-2xl border p-3 transition ${
                active
                  ? "border-stone-900 ring-2 ring-stone-900/10 bg-stone-50"
                  : "border-stone-200 hover:border-stone-400"
              }`}
            >
              <div
                className="h-20 rounded-xl overflow-hidden p-2 flex flex-col justify-between"
                style={{ backgroundColor: template.colors[2] }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-8 h-2 rounded-full"
                    style={{ backgroundColor: template.colors[0] }}
                  />
                  <span
                    className="w-5 h-5 rounded-full"
                    style={{ backgroundColor: template.colors[1] }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[0, 1, 2].map((item) => (
                    <span
                      key={item}
                      className="h-7 rounded-md"
                      style={{
                        backgroundColor:
                          item === 1 ? template.colors[1] : template.colors[0],
                        opacity: item === 1 ? 0.65 : 0.2,
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 mt-3">
                <span className="text-sm font-bold text-stone-900">
                  {template.name}
                </span>
                {active && <Check size={15} className="text-emerald-600" />}
              </div>
              <p className="text-[11px] text-stone-500 mt-1">
                {template.mood}
              </p>
              {applied && (
                <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                  Currently applied
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-stone-200 overflow-hidden">
        <div
          className="px-5 py-5 sm:px-7"
          style={{
            background: `linear-gradient(135deg, ${selected.colors[0]}, ${selected.colors[1]})`,
          }}
        >
          <div className="flex items-center gap-3">
            {store.logo ? (
              <img
                src={store.logo}
                alt=""
                className="w-10 h-10 rounded-xl object-cover bg-white"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white font-bold">
                {store.name.slice(0, 1).toUpperCase() || "S"}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/70">
                Store preview · {selected.name}
              </p>
              <h3 className="text-lg font-bold text-white truncate">
                {store.name || "Your Store"}
              </h3>
              <p className="text-xs text-white/75">/{store.slug}</p>
            </div>
          </div>
          <p className="text-white text-xl sm:text-2xl font-bold mt-6">
            Discover something you love.
          </p>
          <p className="text-white/75 text-xs mt-1">
            A preview of how your storefront can look.
          </p>
        </div>

        <div className="p-4 sm:p-5" style={{ backgroundColor: selected.colors[2] }}>
          <div className="flex items-center justify-between mb-3">
            <p
              className="text-sm font-bold"
              style={{ color: selected.colors[0] }}
            >
              Featured products
            </p>
            <span className="text-[10px] text-stone-500">PREVIEW</span>
          </div>
          {loadingProducts ? (
            <div className="flex items-center gap-2 text-xs text-stone-500 py-5">
              <RefreshCw size={14} className="animate-spin" />
              Loading your products...
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {(products.length
                ? products
                : [
                    { name: "Featured item", price: 120 },
                    { name: "Popular choice", price: 180 },
                    { name: "New arrival", price: 150 },
                  ]
              ).map((product, index) => (
                <div
                  key={`${product.name}-${index}`}
                  className="rounded-xl overflow-hidden bg-white shadow-sm"
                >
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full aspect-square object-cover"
                    />
                  ) : (
                    <div
                      className="w-full aspect-square"
                      style={{
                        backgroundColor: selected.colors[1],
                        opacity: 0.55,
                      }}
                    />
                  )}
                  <div className="p-2">
                    <p className="text-[10px] sm:text-xs font-semibold text-stone-800 line-clamp-1">
                      {product.name}
                    </p>
                    <p className="text-[10px] text-stone-500 mt-1">
                      ₱{Number(product.price || 0).toLocaleString("en-PH")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {templateError && (
        <p className="text-xs text-red-600">{templateError}</p>
      )}
      {templateSuccess && (
        <p className="text-xs text-emerald-700">{templateSuccess}</p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-stone-500">
          {previewTemplate === savedTemplate
            ? "Your selected template is already applied."
            : `${selected.name} is selected for preview. Apply it when you're ready.`}
        </p>
        <button
          type="button"
          onClick={() => void applyTemplate()}
          disabled={savingTemplate || previewTemplate === savedTemplate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
        >
          {savingTemplate ? (
            <>
              <RefreshCw size={15} className="animate-spin" />
              Applying...
            </>
          ) : (
            <>
              <Check size={15} />
              Apply Template
            </>
          )}
        </button>
      </div>
    </section>
  );
}


function StoreSettingsPage() {
  const navigate = useNavigate();

  const { selectedStore, refreshStores } = useDashboardStore();

  const [form, setForm] = useState<StoreSettingsForm>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const inputClass =
    "w-full mt-1.5 rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:bg-white focus:border-stone-400 focus:ring-4 focus:ring-stone-200/50";

  const labelClass =
    "block text-[11px] font-bold uppercase tracking-wider text-stone-500";

  const cardClass =
    "bg-white rounded-2xl border border-stone-200/80 shadow-sm p-5 sm:p-6";

  const primaryContact = useMemo(
    () => form.contacts.find((contact) => contact.isPrimary) ?? form.contacts[0],
    [form.contacts]
  );

  // ============================================
  // LOAD SELECTED STORE
  // ============================================

  useEffect(() => {
    let mounted = true;

    async function loadStore() {
      if (!selectedStore?.id) {
        setLoading(false);
        setError("Please select a store first.");
        return;
      }

      setLoading(true);
      setError("");
      setSuccess("");

      try {
        const { data, error: fetchError } = await supabase
          .from("stores")
          .select("*")
          .eq("id", selectedStore.id)
          .single();

        if (fetchError) throw fetchError;

        if (!mounted) return;

        setForm(getFormFromDatabase(data as Record<string, any>));
      } catch (err) {
        console.error("Load store settings error:", err);

        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load store settings."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadStore();

    return () => {
      mounted = false;
    };
  }, [selectedStore?.id]);

  // ============================================
  // FORM HELPERS
  // ============================================

  const updateField = <K extends keyof StoreSettingsForm>(
    field: K,
    value: StoreSettingsForm[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSuccess("");
  };

  const toggleDelivery = (method: DeliveryMethod) => {
    setForm((previous) => {
      const exists = previous.deliveryMethods.includes(method);

      return {
        ...previous,
        deliveryMethods: exists
          ? previous.deliveryMethods.filter((item) => item !== method)
          : [...previous.deliveryMethods, method],
      };
    });

    setSuccess("");
  };

  const togglePayment = (method: StorePayment["method"]) => {
    setForm((previous) => {
      const exists = previous.payments.some(
        (payment) => payment.method === method
      );

      return {
        ...previous,
        payments: exists
          ? previous.payments.filter(
              (payment) => payment.method !== method
            )
          : [...previous.payments, { method }],
      };
    });

    setSuccess("");
  };

  const updatePayment = (
    method: StorePayment["method"],
    field: keyof StorePayment,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      payments: previous.payments.map((payment) =>
        payment.method === method
          ? { ...payment, [field]: value }
          : payment
      ),
    }));

    setSuccess("");
  };

  const toggleDay = (day: string) => {
    setForm((previous) => ({
      ...previous,
      openDays: previous.openDays.includes(day)
        ? previous.openDays.filter((item) => item !== day)
        : [...previous.openDays, day],
    }));

    setSuccess("");
  };

  // ============================================
  // SAVE STORE SETTINGS
  // ============================================

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedStore?.id || saving) return;

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Store name is required.");
      return;
    }

    if (!form.slug.trim()) {
      setError("Store URL is required.");
      return;
    }

    if (form.deliveryMethods.length === 0) {
      setError("Select at least one delivery method.");
      return;
    }

    if (form.payments.length === 0) {
      setError("Select at least one payment method.");
      return;
    }

    if (
      (form.openTime && !form.closeTime) ||
      (!form.openTime && form.closeTime)
    ) {
      setError("Please provide both opening and closing times.");
      return;
    }

    setSaving(true);

    try {
      // Check whether another store already uses this slug.
      const { data: existingSlug, error: slugError } = await supabase
        .from("stores")
        .select("id")
        .eq("slug", form.slug.trim())
        .neq("id", selectedStore.id)
        .maybeSingle();

      if (slugError) throw slugError;

      if (existingSlug) {
        throw new Error("This store URL is already in use.");
      }

      const primary = primaryContact;

      const contacts: StoreContact[] = form.contacts.map((contact) => ({
        ...contact,
        url: contact.url.trim(),
        label: contact.label?.trim() || undefined,
      }));

      const messengerUrl =
        primary?.channel === "messenger"
          ? primary.url.trim()
          : form.messengerUrl.trim();

      const payments: StorePayment[] = form.payments.map((payment) => ({
        ...payment,
        accountName: payment.accountName?.trim() || undefined,
        accountNumber: payment.accountNumber?.trim() || undefined,
        instructions: payment.instructions?.trim() || undefined,
      }));

      const statusMap: Record<StoreStatus, string> = {
        active: "active",
        paused: "inactive",
        closed: "suspended",
        suspended: "suspended",
      };

      const hours =
        form.openTime && form.closeTime
          ? {
              open: form.openTime,
              close: form.closeTime,
              days: form.openDays,
            }
          : null;

      const updateData = {
        // Basic information
        name: form.name.trim(),
        slug: form.slug.trim(),
        industry: form.industry,
        tagline: form.tagline.trim() || null,
        description: form.description.trim() || null,

        // Branding
        logo: form.logo.trim() || null,
        cover_image: form.coverImage.trim() || null,
        brand_color: form.color,
        secondary_color: form.secondaryColor || null,

        // Contact and location
        contacts,
        messenger_url: messengerUrl || null,
        address: form.address.trim() || null,
        barangay: form.barangay.trim() || null,
        city: form.city.trim() || null,
        google_maps_url: form.googleMapsUrl.trim() || null,
        hours,

        // Fulfillment
        delivery_methods: form.deliveryMethods,
        delivery_fee:
          form.deliveryFee.trim() !== ""
            ? Number(form.deliveryFee)
            : 0,
        delivery_note: form.deliveryNote.trim() || null,

        // Payments
        payment_methods: payments.map((payment) => payment.method),
        payments,

        // Owner information
        owner_name: form.ownerName.trim() || null,
        owner_phone: form.ownerPhone.trim() || null,
        owner_email: form.ownerEmail.trim() || null,

        // Store visibility
        status: statusMap[form.status],
      };

      const { error: updateError } = await supabase
        .from("stores")
        .update(updateData)
        .eq("id", selectedStore.id);

      if (updateError) throw updateError;

      await refreshStores();

      setSuccess("Your store settings have been saved successfully.");
    } catch (err) {
      console.error("Update store settings error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving your store settings."
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // LOADING
  // ============================================

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          <p className="text-sm text-stone-500">
            Loading store settings...
          </p>
        </div>
      </div>
    );
  }

  if (!selectedStore) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <button
          type="button"
          onClick={() => navigate("/dashboard/store")}
          className="flex items-center gap-2 text-sm text-stone-500 mb-6"
        >
          <ArrowLeft size={16} />
          Back to My Store
        </button>

        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
          <StoreIcon className="w-10 h-10 mx-auto text-stone-400 mb-4" />
          <h2 className="text-xl font-bold text-stone-900">
            No Store Selected
          </h2>
          <p className="text-sm text-stone-500 mt-2">
            Select a store before editing its settings.
          </p>
        </div>
      </div>
    );
  }

  // ============================================
  // PAGE
  // ============================================

  return (
    <div className="max-w-4xl mx-auto p-5 sm:p-6 space-y-6 pb-24">
      <div>
        <button
          type="button"
          onClick={() => navigate("/dashboard/store")}
          className="flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900 mb-4"
        >
          <ArrowLeft size={16} />
          Back to My Store
        </button>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              Store Settings
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Manage your store information, branding, contact details, and operations.
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2">
            <StoreIcon size={16} className="text-stone-600" />
            <span className="text-sm font-semibold text-stone-700">
              {selectedStore.name}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 flex items-center gap-2">
          <Check size={17} />
          {success}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* BASIC INFORMATION */}

        <section className={cardClass}>
          <SectionHeader
            icon={StoreIcon}
            title="Basic Information"
            description="Your store identity and public information."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Store Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                className={inputClass}
                placeholder="Store name"
              />
            </div>

            <div>
              <label className={labelClass}>Store URL *</label>
              <div className="flex items-center mt-1.5 rounded-xl border border-stone-200 bg-stone-100/70 overflow-hidden">
                <span className="pl-3 pr-1 text-xs text-stone-400">/t/</span>
                <input
                  required
                  value={form.slug}
                  onChange={(e) =>
                    updateField("slug", slugify(e.target.value))
                  }
                  className="w-full bg-transparent py-2.5 pr-3 text-sm text-stone-700 outline-none"
                  placeholder="your-store"
                />
              </div>
              <p className="text-xs text-stone-400 mt-1.5">
                Changing this URL may affect previously shared store links.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Industry</label>
              <select
                value={form.industry}
                onChange={(e) =>
                  updateField("industry", e.target.value as StoreIndustry)
                }
                className={inputClass}
              >
                {STORE_INDUSTRIES.map((industry) => (
                  <option key={industry.value} value={industry.value}>
                    {industry.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Tagline</label>
              <input
                value={form.tagline}
                onChange={(e) => updateField("tagline", e.target.value)}
                className={inputClass}
                placeholder="A short description of your store"
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                className={inputClass}
                placeholder="Tell customers about your store..."
              />
            </div>
          </div>
        </section>

        {/* BRANDING */}

        <section className={cardClass}>
          <SectionHeader
            icon={Palette}
            title="Branding & Appearance"
            description="Customize the look of your storefront."
          />

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            <div className="md:col-span-2 rounded-2xl border border-stone-200 overflow-hidden bg-stone-50">
              <div
                className="h-28"
                style={{
                  background: `linear-gradient(135deg, ${form.color}, ${form.secondaryColor})`,
                }}
              >
                {form.coverImage && (
                  <img
                    src={form.coverImage}
                    alt="Store cover"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>

              <div className="px-4 pb-4 -mt-7 relative">
                <div className="w-14 h-14 rounded-2xl bg-white border-2 border-white shadow-md overflow-hidden flex items-center justify-center">
                  {form.logo ? (
                    <img
                      src={form.logo}
                      alt="Store logo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="text-stone-300" />
                  )}
                </div>

                <p className="font-bold text-sm mt-2 text-stone-900">
                  {form.name || "Your Store"}
                </p>
                <p className="text-xs text-stone-500">
                  {form.tagline || "Your store tagline"}
                </p>
              </div>
            </div>

            <div className="md:col-span-3 space-y-4">
              <div>
                <label className={labelClass}>Logo URL</label>
                <input
                  type="url"
                  value={form.logo}
                  onChange={(e) => updateField("logo", e.target.value)}
                  className={inputClass}
                  placeholder="https://example.com/logo.png"
                />
              </div>

              <div>
                <label className={labelClass}>Cover Image URL</label>
                <input
                  type="url"
                  value={form.coverImage}
                  onChange={(e) => updateField("coverImage", e.target.value)}
                  className={inputClass}
                  placeholder="https://example.com/cover.jpg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Primary Color</label>
                  <div className="flex items-center gap-2 mt-1.5 rounded-xl border border-stone-200 p-2">
                    <input
                      type="color"
                      value={form.color}
                      onChange={(e) => updateField("color", e.target.value)}
                      className="w-8 h-8 cursor-pointer"
                    />
                    <span className="text-xs font-mono">{form.color}</span>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Secondary Color</label>
                  <div className="flex items-center gap-2 mt-1.5 rounded-xl border border-stone-200 p-2">
                    <input
                      type="color"
                      value={form.secondaryColor}
                      onChange={(e) =>
                        updateField("secondaryColor", e.target.value)
                      }
                      className="w-8 h-8 cursor-pointer"
                    />
                    <span className="text-xs font-mono">
                      {form.secondaryColor}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STOREFRONT TEMPLATE */}

        <StorefrontTemplatePicker
          store={{
            id: selectedStore.id,
            name: form.name || selectedStore.name,
            slug: form.slug || selectedStore.slug,
            logo: form.logo || null,
            storefront_template:
              (selectedStore as typeof selectedStore & {
                storefront_template?: StorefrontTemplate | null;
              }).storefront_template ?? "bistro",
          }}
          onApplied={async () => {
            await refreshStores();
          }}
        />

        {/* CONTACT */}

        <section className={cardClass}>
          <SectionHeader
            icon={MessageCircle}
            title="Contact & Orders"
            description="Where customers can reach your store."
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Contact Channel</label>
              <select
                value={primaryContact?.channel ?? "messenger"}
                onChange={(e) => {
                  const channel = e.target.value as OrderChannel;
                  const next = [...form.contacts];

                  if (next.length > 0) {
                    next[0] = {
                      ...next[0],
                      channel,
                      isPrimary: true,
                    };
                  } else {
                    next.push({
                      channel,
                      url: "",
                      isPrimary: true,
                    });
                  }

                  updateField("contacts", next);
                }}
                className={inputClass}
              >
                {CONTACT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Contact URL / Number</label>
              <input
                value={primaryContact?.url ?? ""}
                onChange={(e) => {
                  const next = [...form.contacts];

                  if (next.length > 0) {
                    next[0] = {
                      ...next[0],
                      url: e.target.value,
                      isPrimary: true,
                    };
                  } else {
                    next.push({
                      channel: "messenger",
                      url: e.target.value,
                      isPrimary: true,
                    });
                  }

                  updateField("contacts", next);
                }}
                className={inputClass}
                placeholder="Messenger URL or contact number"
              />
            </div>

            <div className="sm:col-span-3">
              <label className={labelClass}>Contact Button Label</label>
              <input
                value={primaryContact?.label ?? ""}
                onChange={(e) => {
                  const next = [...form.contacts];

                  if (next.length > 0) {
                    next[0] = {
                      ...next[0],
                      label: e.target.value,
                      isPrimary: true,
                    };
                  } else {
                    next.push({
                      channel: "messenger",
                      url: "",
                      label: e.target.value,
                      isPrimary: true,
                    });
                  }

                  updateField("contacts", next);
                }}
                className={inputClass}
                placeholder="e.g. Order via Messenger"
              />
            </div>
          </div>
        </section>

        {/* LOCATION AND HOURS */}

        <section className={cardClass}>
          <SectionHeader
            icon={MapPin}
            title="Location & Operating Hours"
            description="Help customers find and visit your store."
          />

          <div className="space-y-4">
            <div>
              <label className={labelClass}>Complete Address</label>
              <input
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                className={inputClass}
                placeholder="Street, building, unit or house number"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Barangay</label>
                <input
                  value={form.barangay}
                  onChange={(e) => updateField("barangay", e.target.value)}
                  className={inputClass}
                  placeholder="Barangay"
                />
              </div>

              <div>
                <label className={labelClass}>City / Municipality</label>
                <input
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  className={inputClass}
                  placeholder="City"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Google Maps URL</label>
              <input
                type="url"
                value={form.googleMapsUrl}
                onChange={(e) =>
                  updateField("googleMapsUrl", e.target.value)
                }
                className={inputClass}
                placeholder="https://maps.google.com/..."
              />
            </div>

            <div className="border-t border-stone-100 pt-4">
              <div className="flex items-center gap-2 mb-3">
                <Clock size={15} className="text-stone-500" />
                <p className="text-sm font-semibold text-stone-800">
                  Operating Hours
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Opening Time</label>
                  <input
                    type="time"
                    value={form.openTime}
                    onChange={(e) =>
                      updateField("openTime", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Closing Time</label>
                  <input
                    type="time"
                    value={form.closeTime}
                    onChange={(e) =>
                      updateField("closeTime", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <p className="text-xs text-stone-500 mt-4 mb-2">
                Operating Days
              </p>

              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const active = form.openDays.includes(day);

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold border transition ${
                        active
                          ? "bg-stone-900 border-stone-900 text-white"
                          : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* DELIVERY */}

        <section className={cardClass}>
          <SectionHeader
            icon={Truck}
            title="Delivery & Fulfillment"
            description="Choose how customers receive their orders."
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {DELIVERY_OPTIONS.map(({ value, label }) => {
              const active = form.deliveryMethods.includes(value);

              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => toggleDelivery(value)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                    active
                      ? "bg-stone-900 text-white border-stone-900"
                      : "bg-stone-50 text-stone-600 border-stone-200"
                  }`}
                >
                  {label}
                  {active && <Check size={14} />}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
            <div>
              <label className={labelClass}>Delivery Fee (₱)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.deliveryFee}
                onChange={(e) =>
                  updateField("deliveryFee", e.target.value)
                }
                className={inputClass}
                placeholder="0"
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Delivery Note</label>
              <input
                value={form.deliveryNote}
                onChange={(e) =>
                  updateField("deliveryNote", e.target.value)
                }
                className={inputClass}
                placeholder="Additional delivery information"
              />
            </div>
          </div>
        </section>

        {/* PAYMENTS */}

        <section className={cardClass}>
          <SectionHeader
            icon={Wallet}
            title="Accepted Payments"
            description="Manage your payment methods and account details."
          />

          <div className="flex flex-wrap gap-2 mb-5">
            {PAYMENT_OPTIONS.map(({ value, label }) => {
              const active = form.payments.some(
                (payment) => payment.method === value
              );

              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => togglePayment(value)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "bg-emerald-600 border-emerald-600 text-white"
                      : "bg-stone-50 border-stone-200 text-stone-600"
                  }`}
                >
                  {active && <Check size={14} />}
                  {label}
                </button>
              );
            })}
          </div>

          {form.payments.map((payment) => (
            <div
              key={payment.method}
              className="border border-stone-200 rounded-xl p-4 mb-3"
            >
              <p className="font-semibold text-sm text-stone-800 capitalize mb-3">
                {PAYMENT_OPTIONS.find(
                  (option) => option.value === payment.method
                )?.label ?? payment.method}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Account Name</label>
                  <input
                    value={payment.accountName ?? ""}
                    onChange={(e) =>
                      updatePayment(
                        payment.method,
                        "accountName",
                        e.target.value
                      )
                    }
                    className={inputClass}
                    placeholder="Account holder"
                  />
                </div>

                <div>
                  <label className={labelClass}>Account / Mobile Number</label>
                  <input
                    value={payment.accountNumber ?? ""}
                    onChange={(e) =>
                      updatePayment(
                        payment.method,
                        "accountNumber",
                        e.target.value
                      )
                    }
                    className={inputClass}
                    placeholder="Account number"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Payment Instructions</label>
                  <textarea
                    rows={2}
                    value={payment.instructions ?? ""}
                    onChange={(e) =>
                      updatePayment(
                        payment.method,
                        "instructions",
                        e.target.value
                      )
                    }
                    className={inputClass}
                    placeholder="Instructions for customers"
                  />
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* OWNER AND STATUS */}

        <section className={cardClass}>
          <SectionHeader
            icon={User}
            title="Owner Information"
            description="Internal store contact information."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Owner Name</label>
              <input
                value={form.ownerName}
                onChange={(e) => updateField("ownerName", e.target.value)}
                className={inputClass}
                placeholder="Full name"
              />
            </div>

            <div>
              <label className={labelClass}>Owner Phone</label>
              <input
                type="tel"
                value={form.ownerPhone}
                onChange={(e) => updateField("ownerPhone", e.target.value)}
                className={inputClass}
                placeholder="09XXXXXXXXX"
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Owner Email</label>
              <input
                type="email"
                value={form.ownerEmail}
                onChange={(e) => updateField("ownerEmail", e.target.value)}
                className={inputClass}
                placeholder="owner@example.com"
              />
            </div>
          </div>

          <div className="border-t border-stone-100 mt-5 pt-5">
            <label className={labelClass}>Store Status</label>
            <select
              value={form.status === "closed" ? "suspended" : form.status}
              onChange={(e) =>
                updateField("status", e.target.value as StoreStatus)
              }
              className={inputClass}
            >
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="suspended">Closed / Suspended</option>
            </select>

            <p className="text-xs text-stone-400 mt-2">
              Pausing or closing your store changes its visibility to customers.
            </p>
          </div>
        </section>

        {/* SAVE BAR */}

        <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/90 backdrop-blur-md px-4 py-3 shadow-lg">
          <button
            type="button"
            onClick={() => navigate("/dashboard/store")}
            className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default StoreSettingsPage;

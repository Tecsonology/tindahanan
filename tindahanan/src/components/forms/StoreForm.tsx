import { useState, type FormEvent } from "react";
import {
  Store,
  Palette,
  MessageCircle,
  MapPin,
  Clock,
  Truck,
  Wallet,
  User,
  Settings,
  Check,
  Sparkles,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type {
  NewStore,
  DeliveryMethod,
  StorePayment,
  OrderChannel,
  StoreIndustry
} from "../../types";

import { STORE_INDUSTRIES } from "../../types";

interface StoreFormProps {
  onSubmit: (store: NewStore) => void;
  onCancel?: () => void;
}

const STEPS = [
  { id: 1, title: "Basics", description: "Store details" },
  { id: 2, title: "Branding", description: "Logo & colors" },
  { id: 3, title: "Contact", description: "Location & hours" },
  { id: 4, title: "Fulfillment", description: "Delivery & pay" },
  { id: 5, title: "Finish", description: "Owner & settings" },
];

const deliveryOptions: { value: DeliveryMethod; label: string }[] = [
  { value: "pickup", label: "Pickup" },
  { value: "grab", label: "Grab" },
  { value: "lalamove", label: "Lalamove" },
  { value: "rider", label: "Own Rider" },
];

const paymentOptions: { value: StorePayment["method"]; label: string }[] = [
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "bank", label: "Bank Transfer" },
  { value: "cod", label: "COD" },
  { value: "cash", label: "Cash" },
];

const contactOptions: { value: OrderChannel; label: string }[] = [
  { value: "messenger", label: "Messenger" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "phone", label: "Phone Call" },
];

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: React.ElementType;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-9 h-9 rounded-xl bg-stone-100 border border-stone-200/80 flex items-center justify-center shrink-0 text-stone-700">
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-bold text-stone-900 leading-tight">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

function StoreForm({ onSubmit, onCancel }: StoreFormProps) {
  const [step, setStep] = useState(1);

  // BASIC INFORMATION
  // BASIC INFORMATION
const [name, setName] = useState("");
const [industry, setIndustry] =
  useState<StoreIndustry>("food_beverage");
const [tagline, setTagline] = useState("");
const [description, setDescription] = useState("");

  // BRANDING
  const [logo, setLogo] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [color, setColor] = useState("#0d4d2e");
  const [secondaryColor, setSecondaryColor] = useState("#c61818");

  // CONTACT
  const [contactChannel, setContactChannel] =
    useState<OrderChannel>("messenger");
  const [contactUrl, setContactUrl] = useState("");
  const [contactLabel, setContactLabel] = useState("");

  // LOCATION
  const [address, setAddress] = useState("");
  const [barangay, setBarangay] = useState("");
  const [city, setCity] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");

  // HOURS
  const [openTime, setOpenTime] = useState("");
  const [closeTime, setCloseTime] = useState("");

  // DELIVERY
  const [deliveryMethods, setDeliveryMethods] =
    useState<DeliveryMethod[]>(["pickup"]);
  const [deliveryFee, setDeliveryFee] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");

  // PAYMENTS
  const [paymentMethods, setPaymentMethods] =
    useState<StorePayment["method"][]>(["cash"]);
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [paymentInstructions, setPaymentInstructions] = useState("");

  // OWNER
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");

  // SETTINGS
  const [status, setStatus] = useState<NewStore["status"]>("active");
  const [plan, setPlan] = useState<NewStore["plan"]>("free");
  const [isFeatured, setIsFeatured] = useState(false);

  const toggleDelivery = (method: DeliveryMethod) => {
    setDeliveryMethods((prev) =>
      prev.includes(method)
        ? prev.filter((item) => item !== method)
        : [...prev, method]
    );
  };

  const togglePayment = (method: StorePayment["method"]) => {
    setPaymentMethods((prev) =>
      prev.includes(method)
        ? prev.filter((item) => item !== method)
        : [...prev, method]
    );
  };

  const slug = createSlug(name);

  // Per-step validation
  const isStepValid = (current: number) => {
  if (current === 1) {
    return name.trim().length > 0 && industry.length > 0;
  }
    if (current === 4)
      return deliveryMethods.length > 0 && paymentMethods.length > 0;
    return true;
  };

  const canSubmit =
    name.trim().length > 0 &&
    deliveryMethods.length > 0 &&
    paymentMethods.length > 0;

  const handleNext = () => {
    if (step < STEPS.length && isStepValid(step)) {
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((s) => s - 1);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step !== STEPS.length) {
      handleNext();
      return;
    }
    if (!canSubmit || !color) return;

    const contacts = contactUrl.trim()
      ? [
          {
            channel: contactChannel,
            url: contactUrl.trim(),
            label: contactLabel.trim() || undefined,
            isPrimary: true,
          },
        ]
      : [];

    const payments: StorePayment[] = paymentMethods.map((method) => ({
      method,
      accountName: accountName.trim() || undefined,
      accountNumber: accountNumber.trim() || undefined,
      instructions: paymentInstructions.trim() || undefined,
    }));

    const store: NewStore = {
      name: name.trim(),
      slug,
      industry,
      tagline: tagline.trim() || undefined,
      description: description.trim() || undefined,

      logo: logo.trim() || undefined,
      coverImage: coverImage.trim() || undefined,
      color,
      secondaryColor: secondaryColor || undefined,

      contacts,
      messengerUrl:
        contactChannel === "messenger"
          ? contactUrl.trim() || undefined
          : undefined,

      address: address.trim() || undefined,
      barangay: barangay.trim() || undefined,
      city: city.trim() || undefined,
      googleMapsUrl: googleMapsUrl.trim() || undefined,

      hours:
        openTime && closeTime
          ? { open: openTime, close: closeTime }
          : undefined,

      status,
      payments,
      products: [],
      categories: [],

      deliveryMethods,
      deliveryFee: deliveryFee !== "" ? Number(deliveryFee) : undefined,
      deliveryNote: deliveryNote.trim() || undefined,

      ownerName: ownerName.trim() || undefined,
      ownerPhone: ownerPhone.trim() || undefined,
      ownerEmail: ownerEmail.trim() || undefined,

      plan,
      isFeatured,
    };

    onSubmit(store);
  };

  const cardClass =
    "bg-white rounded-2xl border border-stone-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5 sm:p-6";
  const inputClass =
    "w-full mt-1.5 rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-all focus:bg-white focus:border-stone-400 focus:ring-4 focus:ring-stone-200/50";
  const labelClass =
    "block text-[11px] font-bold uppercase tracking-wider text-stone-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-24 max-w-3xl mx-auto">
      {/* HEADER */}
      <div className="pb-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-full mb-2">
          <Sparkles className="w-3 h-3" />
          Step {step} of {STEPS.length}
        </span>
        <h2 className="text-2xl font-bold tracking-tight text-stone-900">
          Create Store
        </h2>
        <p className="text-sm text-stone-500 mt-1">
          Set up a new store on MineYu in a few quick steps.
        </p>
      </div>

      {/* STEPPER */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-3 sm:p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((item) => {
            const isActive = step === item.id;
            const isCompleted = step > item.id;
            const canJump =
              item.id <= step || (item.id > 1 && name.trim().length > 0);

            return (
              <button
                key={item.id}
                type="button"
                disabled={!canJump}
                onClick={() => canJump && setStep(item.id)}
                className={`flex flex-col items-center text-center gap-1.5 p-2 rounded-xl transition-all ${
                  isActive
                    ? "bg-stone-900 text-white shadow-sm"
                    : isCompleted
                    ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    : "text-stone-400 hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                    isActive
                      ? "bg-white text-stone-900"
                      : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-stone-200 text-stone-500"
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.id}
                </span>
                <div className="hidden sm:block">
                  <p className="text-xs font-bold leading-tight">{item.title}</p>
                  <p
                    className={`text-[10px] leading-tight mt-0.5 ${
                      isActive
                        ? "text-stone-300"
                        : isCompleted
                        ? "text-emerald-700/80"
                        : "text-stone-400"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: BASIC INFORMATION */}
      {step === 1 && (
        <section className={cardClass}>
          <SectionHeader
            icon={Store}
            title="Basic Information"
            subtitle="Core details customers see first"
          />
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Store Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Desarapen"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Store Slug</label>
                <div className="flex items-center mt-1.5 rounded-xl border border-stone-200 bg-stone-100/70 overflow-hidden">
                  <span className="pl-3 pr-1 text-xs text-stone-400 select-none">
                    /
                  </span>
                  <input
                    readOnly
                    value={slug}
                    placeholder="your-store-name"
                    className="w-full bg-transparent py-2.5 pr-3 text-sm text-stone-600 outline-none"
                  />
                </div>
              </div>
              <div>
  <label className={labelClass}>Store Industry *</label>

  <select
    required
    value={industry}
    onChange={(e) =>
      setIndustry(e.target.value as StoreIndustry)
    }
    className={inputClass}
  >
    {STORE_INDUSTRIES.map((item) => (
      <option key={item.value} value={item.value}>
        {item.label}
      </option>
    ))}
  </select>

  <p className="text-xs text-stone-400 mt-1.5">
    Select the industry that best describes your business.
    This helps MineYu organize your store experience.
  </p>
</div>
            </div>

            <div>
              <label className={labelClass}>Tagline</label>
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Short, memorable description"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell customers about your store, specialties, or story..."
                className={inputClass}
              />
            </div>
          </div>
        </section>
      )}

      {/* STEP 2: BRANDING */}
      {step === 2 && (
        <section className={cardClass}>
          <SectionHeader
            icon={Palette}
            title="Branding & Appearance"
            subtitle="Live storefront card preview"
          />

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
            {/* LIVE CARD PREVIEW */}
            <div className="md:col-span-2 rounded-2xl border border-stone-200 overflow-hidden bg-stone-50">
              <div
                className="h-24 relative"
                style={{
                  background: coverImage
                    ? undefined
                    : `linear-gradient(135deg, ${color}, ${secondaryColor})`,
                }}
              >
                {coverImage && (
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
                {isFeatured && (
                  <span className="absolute top-2 right-2 bg-white/90 backdrop-blur text-stone-900 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                    Featured
                  </span>
                )}
              </div>
              <div className="px-4 pb-4 -mt-7 relative">
                <div className="w-14 h-14 rounded-2xl bg-white border-2 border-white shadow-md overflow-hidden flex items-center justify-center">
                  {logo ? (
                    <img
                      src={logo}
                      alt="Logo preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-stone-300" />
                  )}
                </div>
                <p className="font-bold text-sm text-stone-900 mt-2 truncate">
                  {name || "Your Store Name"}
                </p>
                <p className="text-xs text-stone-500 truncate">
                  {tagline || "Store tagline appears here"}
                </p>
              </div>
            </div>

            <div className="md:col-span-3 space-y-4">
              <div>
                <label className={labelClass}>Logo URL</label>
                <input
                  type="url"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="https://.../logo.png"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Cover Image URL</label>
                <input
                  type="url"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://.../cover.jpg"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className={labelClass}>Primary Color</label>
                  <label className="mt-1.5 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/50 px-2.5 py-2 cursor-pointer">
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent p-0"
                    />
                    <span className="text-xs font-mono text-stone-600 uppercase">
                      {color}
                    </span>
                  </label>
                </div>
                <div>
                  <label className={labelClass}>Secondary Color</label>
                  <label className="mt-1.5 flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50/50 px-2.5 py-2 cursor-pointer">
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent p-0"
                    />
                    <span className="text-xs font-mono text-stone-600 uppercase">
                      {secondaryColor}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* STEP 3: CONTACT, LOCATION & HOURS */}
      {step === 3 && (
        <div className="space-y-5">
          <section className={cardClass}>
            <SectionHeader
              icon={MessageCircle}
              title="Contact & Orders"
              subtitle="Primary channel where customers send orders"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Channel</label>
                <select
                  value={contactChannel}
                  onChange={(e) =>
                    setContactChannel(e.target.value as OrderChannel)
                  }
                  className={inputClass}
                >
                  {contactOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Contact URL / Number</label>
                <input
                  value={contactUrl}
                  onChange={(e) => setContactUrl(e.target.value)}
                  placeholder="https://m.me/yourstore or 09XXXXXXXXX"
                  className={inputClass}
                />
              </div>
            </div>
            <div className="mt-4">
              <label className={labelClass}>Button / Contact Label</label>
              <input
                value={contactLabel}
                onChange={(e) => setContactLabel(e.target.value)}
                placeholder="e.g. Order via Messenger"
                className={inputClass}
              />
            </div>
          </section>

          <section className={cardClass}>
            <SectionHeader
              icon={MapPin}
              title="Location & Hours"
              subtitle="Help local buyers find and visit you"
            />
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Complete Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, building, unit/house number"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Barangay</label>
                  <input
                    value={barangay}
                    onChange={(e) => setBarangay(e.target.value)}
                    placeholder="Barangay"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>City / Municipality</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Pasay City"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Google Maps URL</label>
                <input
                  type="url"
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className={inputClass}
                />
              </div>

              <div className="pt-3 border-t border-stone-100 grid grid-cols-2 gap-4">
                <div>
                  <label className={`${labelClass} flex items-center gap-1`}>
                    <Clock className="w-3 h-3" /> Opening Time
                  </label>
                  <input
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`${labelClass} flex items-center gap-1`}>
                    <Clock className="w-3 h-3" /> Closing Time
                  </label>
                  <input
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* STEP 4: DELIVERY & PAYMENTS */}
      {step === 4 && (
        <div className="space-y-5">
          <section className={cardClass}>
            <SectionHeader
              icon={Truck}
              title="Delivery Methods *"
              subtitle="Select at least one fulfillment option"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
              {deliveryOptions.map(({ value, label }) => {
                const active = deliveryMethods.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => toggleDelivery(value)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      active
                        ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    <span>{label}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Delivery Fee (₱)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  placeholder="Varies if blank"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Delivery Note</label>
                <input
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="e.g. Buyer shoulders Lalamove/Grab fee"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <SectionHeader
              icon={Wallet}
              title="Accepted Payments *"
              subtitle="Shared details apply to all selected methods"
            />
            <div className="flex flex-wrap gap-2 mb-5">
              {paymentOptions.map(({ value, label }) => {
                const active = paymentMethods.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => togglePayment(value)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      active
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Account Name</label>
                <input
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Account holder name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Account / Mobile Number</label>
                <input
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="09XXXXXXXXX or acct no."
                  className={inputClass}
                />
              </div>
            </div>
            <div className="mt-4">
              <label className={labelClass}>Payment Instructions</label>
              <textarea
                rows={2}
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                placeholder="e.g. Send screenshot of payment on Messenger to confirm."
                className={inputClass}
              />
            </div>
          </section>
        </div>
      )}

      {/* STEP 5: OWNER & SETTINGS */}
      {step === 5 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className={cardClass}>
            <SectionHeader
              icon={User}
              title="Store Owner"
              subtitle="Internal contact details"
            />
            <div className="space-y-3.5">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Owner name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phone</label>
                <input
                  type="tel"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="09XXXXXXXXX"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="owner@example.com"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <SectionHeader
              icon={Settings}
              title="Store Settings"
              subtitle="Visibility & subscription"
            />
            <div className="space-y-3.5">
              <div>
                <label className={labelClass}>Store Status</label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as NewStore["status"])
                  }
                  className={inputClass}
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Subscription Plan</label>
                <select
                  value={plan}
                  onChange={(e) =>
                    setPlan(e.target.value as NewStore["plan"])
                  }
                  className={inputClass}
                >
                  <option value="starter">Starter</option>
                  <option value="pro">Pro</option>
                </select>
              </div>

              <label className="flex items-center justify-between pt-3 border-t border-stone-100 cursor-pointer">
                <span className="text-xs font-semibold text-stone-700">
                  Feature this store
                </span>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-stone-900 rounded"
                />
              </label>
            </div>
          </section>
        </div>
      )}

      {/* STICKY NAVIGATION BAR */}
      <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white/85 backdrop-blur-md px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
        <div className="flex items-center gap-2">
          {step === 1 && onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          )}
        </div>

        {step < STEPS.length ? (
          <button
            type="button"
            onClick={handleNext}
            disabled={!isStepValid(step)}
            className="inline-flex items-center gap-1 px-6 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSubmit}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            Create Store
          </button>
        )}
      </div>
    </form>
  );
}

export default StoreForm;

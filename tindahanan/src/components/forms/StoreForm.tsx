
import { useState, type FormEvent } from "react";
import type {
  NewStore,
  DeliveryMethod,
  StorePayment,
  OrderChannel,
} from "../../types";

interface StoreFormProps {
  onSubmit: (store: NewStore) => void;
  onCancel?: () => void;
}

const deliveryOptions: DeliveryMethod[] = [
  "pickup",
  "grab",
  "lalamove",
  "rider",
  "both",
];

const paymentOptions: StorePayment["method"][] = [
  "gcash",
  "maya",
  "bank",
  "cod",
  "cash",
];

const contactOptions: OrderChannel[] = [
  "messenger",
  "whatsapp",
  "sms",
  "phone",
];

function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function StoreForm({ onSubmit, onCancel }: StoreFormProps) {
  // BASIC INFORMATION
  const [name, setName] = useState("");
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
  const [status, setStatus] =
    useState<NewStore["status"]>("active");
  const [plan, setPlan] =
    useState<NewStore["plan"]>("starter");
  const [isFeatured, setIsFeatured] = useState(false);

  const toggleDelivery = (method: DeliveryMethod) => {
    setDeliveryMethods((previous) =>
      previous.includes(method)
        ? previous.filter((item) => item !== method)
        : [...previous, method]
    );
  };

  const togglePayment = (method: StorePayment["method"]) => {
    setPaymentMethods((previous) =>
      previous.includes(method)
        ? previous.filter((item) => item !== method)
        : [...previous, method]
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      !name.trim() ||
      !color ||
      deliveryMethods.length === 0 ||
      paymentMethods.length === 0
    ) {
      return;
    }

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

    const payments: StorePayment[] = paymentMethods.map(
      (method) => ({
        method,
        accountName: accountName.trim() || undefined,
        accountNumber: accountNumber.trim() || undefined,
        instructions: paymentInstructions.trim() || undefined,
      })
    );

    const store: NewStore = {
      name: name.trim(),
      slug: createSlug(name),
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
          ? {
              open: openTime,
              close: closeTime,
            }
          : undefined,

      status,
      payments,

      products: [],
      categories: [],

      deliveryMethods,
      deliveryFee:
        deliveryFee !== "" ? Number(deliveryFee) : undefined,
      deliveryNote: deliveryNote.trim() || undefined,

      ownerName: ownerName.trim() || undefined,
      ownerPhone: ownerPhone.trim() || undefined,
      ownerEmail: ownerEmail.trim() || undefined,

      plan,
      isFeatured,
    };

    onSubmit(store);
  };

  const inputClass =
    "w-full mt-1.5 rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-stone-300";

  const labelClass =
    "block text-xs font-semibold text-stone-600";

  const sectionClass =
    "space-y-4 border-b border-stone-100 pb-6";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Create Store</h2>
        <p className="text-sm text-stone-500 mt-1">
          Set up a new shop on Tindahanan.
        </p>
      </div>

      {/* BASIC INFORMATION */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">
          Basic Information
        </h3>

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
          <input
            readOnly
            value={createSlug(name)}
            placeholder="your-store-name"
            className={`${inputClass} bg-stone-50 text-stone-500`}
          />
          <p className="text-xs text-stone-400 mt-1">
            Automatically generated from the store name.
          </p>
        </div>

        <div>
          <label className={labelClass}>Tagline</label>
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="A short store tagline"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell customers about your store..."
            className={inputClass}
          />
        </div>
      </section>

      {/* BRANDING */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">Store Branding</h3>

        <div>
          <label className={labelClass}>Logo URL</label>
          <input
            type="url"
            value={logo}
            onChange={(e) => setLogo(e.target.value)}
            placeholder="https://example.com/logo.png"
            className={inputClass}
          />
          {logo && (
            <img
              src={logo}
              alt="Store logo preview"
              className="mt-3 w-20 h-20 object-cover rounded-xl border"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
        </div>

        <div>
          <label className={labelClass}>Cover Image URL</label>
          <input
            type="url"
            value={coverImage}
            onChange={(e) => setCoverImage(e.target.value)}
            placeholder="https://example.com/cover.jpg"
            className={inputClass}
          />
          {coverImage && (
            <img
              src={coverImage}
              alt="Store cover preview"
              className="mt-3 w-full h-32 object-cover rounded-xl border"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Primary Color</label>
            <div className="flex items-center gap-2 mt-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-10 h-10"
              />
              <span className="text-xs text-stone-500">{color}</span>
            </div>
          </div>

          <div>
            <label className={labelClass}>Secondary Color</label>
            <div className="flex items-center gap-2 mt-2">
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) =>
                  setSecondaryColor(e.target.value)
                }
                className="w-10 h-10"
              />
              <span className="text-xs text-stone-500">
                {secondaryColor}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">
          Contact & Orders
        </h3>

        <div>
          <label className={labelClass}>Contact Channel</label>
          <select
            value={contactChannel}
            onChange={(e) =>
              setContactChannel(e.target.value as OrderChannel)
            }
            className={inputClass}
          >
            {contactOptions.map((channel) => (
              <option key={channel} value={channel}>
                {channel.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Contact URL / Number</label>
          <input
            value={contactUrl}
            onChange={(e) => setContactUrl(e.target.value)}
            placeholder="Messenger link, WhatsApp link, or phone number"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Contact Label</label>
          <input
            value={contactLabel}
            onChange={(e) => setContactLabel(e.target.value)}
            placeholder="e.g. Chat with us"
            className={inputClass}
          />
        </div>
      </section>

      {/* LOCATION */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">Store Location</h3>

        <div>
          <label className={labelClass}>Complete Address</label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, building, and house number"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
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
              placeholder="City"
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
      </section>

      {/* HOURS */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">Operating Hours</h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Opening Time</label>
            <input
              type="time"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Closing Time</label>
            <input
              type="time"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* DELIVERY */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">Delivery Methods</h3>

        <div className="grid grid-cols-2 gap-3">
          {deliveryOptions.map((method) => (
            <label
              key={method}
              className="flex items-center gap-2 text-sm capitalize"
            >
              <input
                type="checkbox"
                checked={deliveryMethods.includes(method)}
                onChange={() => toggleDelivery(method)}
              />
              {method}
            </label>
          ))}
        </div>

        <div>
          <label className={labelClass}>Delivery Fee (₱)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={deliveryFee}
            onChange={(e) => setDeliveryFee(e.target.value)}
            placeholder="Leave blank if fee varies"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Delivery Note</label>
          <textarea
            rows={2}
            value={deliveryNote}
            onChange={(e) => setDeliveryNote(e.target.value)}
            placeholder="Delivery instructions for customers..."
            className={inputClass}
          />
        </div>
      </section>

      {/* PAYMENTS */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">Accepted Payments</h3>

        <div className="grid grid-cols-2 gap-3">
          {paymentOptions.map((method) => (
            <label
              key={method}
              className="flex items-center gap-2 text-sm uppercase"
            >
              <input
                type="checkbox"
                checked={paymentMethods.includes(method)}
                onChange={() => togglePayment(method)}
              />
              {method}
            </label>
          ))}
        </div>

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
          <label className={labelClass}>Account Number</label>
          <input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="Account or mobile number"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Payment Instructions</label>
          <textarea
            rows={2}
            value={paymentInstructions}
            onChange={(e) =>
              setPaymentInstructions(e.target.value)
            }
            placeholder="Instructions for customers..."
            className={inputClass}
          />
        </div>
        <p className="text-xs text-stone-400">
          These payment details will be applied to each selected payment method.
          You can edit them individually later.
        </p>
      </section>

      {/* OWNER */}
      <section className={sectionClass}>
        <h3 className="font-semibold text-sm">Store Owner</h3>

        <div>
          <label className={labelClass}>Owner Name</label>
          <input
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="Full name"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Owner Phone</label>
          <input
            type="tel"
            value={ownerPhone}
            onChange={(e) => setOwnerPhone(e.target.value)}
            placeholder="09XXXXXXXXX"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Owner Email</label>
          <input
            type="email"
            value={ownerEmail}
            onChange={(e) => setOwnerEmail(e.target.value)}
            placeholder="owner@example.com"
            className={inputClass}
          />
        </div>
      </section>

      {/* SETTINGS */}
      <section className="space-y-4">
        <h3 className="font-semibold text-sm">Store Settings</h3>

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

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
          />
          Feature this store
        </label>
      </section>

      {/* ACTIONS */}
      <div className="flex gap-2 pt-3 border-t">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-stone-200 py-3 text-sm font-semibold"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={
            !name.trim() ||
            deliveryMethods.length === 0 ||
            paymentMethods.length === 0
          }
          className="flex-1 rounded-xl bg-stone-900 text-white py-3 text-sm font-semibold disabled:opacity-40"
        >
          Create Store
        </button>
      </div>
    </form>
  );
}

export default StoreForm;

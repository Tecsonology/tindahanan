
import { useState, useMemo, useEffect } from "react";
import { useParams } from "react-router";
import { getStoreBySlug } from "./helper/GetStoreBySlug";
import { supabase } from "./lib/supabase";

import type {
  Store,
  Product,
  CartItem,
  DeliveryMethod,
  StorePayment,
  Sizes,
} from "./types";

function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [ isSubmitting, setIsSubmitting ] = useState(false)

  // ============================================
  // STATE
  // ============================================

  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [selectedSize, setSelectedSize] =
    useState<Sizes | null>(null);

  const [selectedQuantity, setSelectedQuantity] = useState(1);

  // CHECKOUT STEPS
  const [checkoutStep, setCheckoutStep] = useState(1);

  // CUSTOMER DETAILS
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // DELIVERY
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>("pickup");

  const [deliveryAddress, setDeliveryAddress] = useState("");

  // PAYMENT
  const [paymentMethod, setPaymentMethod] =
    useState<StorePayment["method"]>("gcash");

  const [orderNote, setOrderNote] = useState("");

  const [sendError, setSendError] = useState("");
  const [copiedOrder, setCopiedOrder] = useState(false);

  // ============================================
  // LOAD STORE FROM SUPABASE
  // ============================================

  useEffect(() => {
    let isMounted = true;

    const loadStore = async () => {
      if (!slug) {
        setStore(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError("");

      try {
        const result = await getStoreBySlug(slug);

        if (isMounted) {
          setStore(result ?? null);
        }
      } catch (error) {
        console.error("Failed to load store:", error);

        if (isMounted) {
          setStore(null);
          setLoadError("Unable to load this store. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadStore();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  // ============================================
  // INITIALIZE CHECKOUT DEFAULTS
  // ============================================

  useEffect(() => {
    if (!store) return;

    setDeliveryMethod(store.deliveryMethods[0] ?? "pickup");
    setPaymentMethod(store.payments[0]?.method ?? "gcash");
  }, [store?.id]);

  // ============================================
  // HELPERS
  // ============================================

  const brandColor = store?.color || "#0d4d2e";
  const isStoreClosed = store?.status !== "active";

  const getProductPrice = (
    product: Product,
    size?: Sizes | null
  ) => size?.price ?? product.price;

  const getCartKey = (
    productId: string,
    size?: Sizes | null
  ) => `${productId}::${size?.sizeName ?? "default"}`;

  const getProductQuantity = (productId: string) =>
    cart
      .filter((item) => item.product.id === productId)
      .reduce((sum, item) => sum + item.quantity, 0);

  const getAvailableStock = (product: Product) => {
    if (product.stock === undefined || product.stock === null) {
      return Infinity;
    }

    return Math.max(
      0,
      product.stock - getProductQuantity(product.id)
    );
  };

  // ============================================
  // CATEGORIES
  // ============================================

  const categories = useMemo(() => {
    if (!store) return [];

    if (store.categories?.length) {
      return store.categories
        .filter((category) => category.isActive !== false)
        .sort(
          (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
        )
        .map((category) => ({
          name: category.name,
          icon: category.icon,
        }));
    }

    const uniqueNames = Array.from(
      new Set(store.products.map((product) => product.category))
    );

    return uniqueNames.map((name) => ({
      name,
      icon: undefined,
    }));
  }, [store]);

  // ============================================
  // FILTER PRODUCTS
  // ============================================

  const filteredProducts = useMemo(() => {
    if (!store) return [];

    return store.products
      .filter((product) => product.status !== "hidden")
      .filter((product) =>
        activeCategory === "All"
          ? true
          : product.category === activeCategory
      )
      .filter((product) => {
        const query = searchQuery.trim().toLowerCase();

        if (!query) return true;

        return (
          product.name.toLowerCase().includes(query) ||
          product.description?.toLowerCase().includes(query)
        );
      })
      .sort(
        (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)
      );
  }, [store, activeCategory, searchQuery]);

  // ============================================
  // PROMOS
  // ============================================

  const activePromos = useMemo(
    () => store?.promos?.filter((promo) => promo.isActive) ?? [],
    [store]
  );

  // ============================================
  // CART
  // ============================================

  const addToCart = (
    product: Product,
    quantity = 1,
    size?: Sizes | null
  ) => {
    if (
      !store ||
      store.status !== "active" ||
      product.status !== "available" ||
      quantity < 1
    ) {
      return;
    }

    const availableStock = getAvailableStock(product);

    if (quantity > availableStock) {
      setSendError(
        `Only ${availableStock} more ${product.name} available.`
      );
      return;
    }

    const key = getCartKey(product.id, size);

    setCart((previous) => {
      const existing = previous.find(
        (item) => getCartKey(item.product.id, item.size) === key
      );

      if (existing) {
        return previous.map((item) =>
          getCartKey(item.product.id, item.size) === key
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [
        ...previous,
        {
          product,
          quantity,
          ...(size ? { size } : {}),
        },
      ];
    });

    setSendError("");
  };

  const updateQuantity = (
    productId: string,
    size: Sizes | null | undefined,
    delta: number
  ) => {
    const key = getCartKey(productId, size);

    setCart((previous) =>
      previous
        .map((item) => {
          if (getCartKey(item.product.id, item.size) !== key) {
            return item;
          }

          const nextQuantity = item.quantity + delta;

          if (nextQuantity <= 0) return null;

          return {
            ...item,
            quantity: nextQuantity,
          };
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const updateItemNote = (
    productId: string,
    size: Sizes | null | undefined,
    note: string
  ) => {
    const key = getCartKey(productId, size);

    setCart((previous) =>
      previous.map((item) =>
        getCartKey(item.product.id, item.size) === key
          ? { ...item, note }
          : item
      )
    );
  };

  // ============================================
  // TOTALS
  // ============================================

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const subtotal = cart.reduce(
    (sum, item) =>
      sum +
      getProductPrice(item.product, item.size) * item.quantity,
    0
  );

  const deliveryFee =
    deliveryMethod === "pickup" ? 0 : store?.deliveryFee ?? 0;

  const grandTotal = subtotal + deliveryFee;

  // ============================================
  // PRODUCT MODAL
  // ============================================

  const openProductModal = (product: Product) => {
    if (
      product.status !== "available" ||
      isStoreClosed ||
      getAvailableStock(product) <= 0
    ) {
      return;
    }

    setSelectedProduct(product);
    setSelectedSize(product.size?.[0] ?? null);
    setSelectedQuantity(1);
  };

  const closeProductModal = () => {
    setSelectedProduct(null);
    setSelectedSize(null);
    setSelectedQuantity(1);
  };

  const handleAddSelectedProduct = () => {
    if (!selectedProduct) return;

    addToCart(
      selectedProduct,
      selectedQuantity,
      selectedSize
    );

    closeProductModal();
  };

  // ============================================
  // CHECKOUT NAVIGATION
  // ============================================

  const openCheckout = () => {
    setCheckoutStep(1);
    setSendError("");
    setIsCartOpen(true);
  };

  const closeCheckout = () => {
    setIsCartOpen(false);
    setCheckoutStep(1);
    setSendError("");
  };

  const nextCheckoutStep = () => {
    setSendError("");

    if (checkoutStep === 1 && cart.length === 0) {
      setSendError("Please add at least one item.");
      return;
    }

    if (checkoutStep === 2 && !customerName.trim()) {
      setSendError("Please enter your name.");
      return;
    }

    if (
      checkoutStep === 3 &&
      deliveryMethod !== "pickup" &&
      !deliveryAddress.trim()
    ) {
      setSendError("Please enter your complete delivery address.");
      return;
    }

    setCheckoutStep((previous) =>
      Math.min(previous + 1, 5)
    );
  };

  const previousCheckoutStep = () => {
    setSendError("");
    setCheckoutStep((previous) =>
      Math.max(previous - 1, 1)
    );
  };

  // ============================================
  // MESSENGER ORDER MESSAGE
  // ============================================

  const buildMessengerText = () => {
    if (!store) return "";

    const lines = [
      `🛒 *NEW ORDER — ${store.name.toUpperCase()}*`,
      "────────────────────",

      ...cart.map((item, index) => {
        const price = getProductPrice(
          item.product,
          item.size
        );

        return [
          `${index + 1}. ${item.quantity}x ${item.product.name}`,
          item.size
            ? `   Size: ${item.size.sizeName}`
            : null,
          `   ₱${price} × ${item.quantity} = ₱${price * item.quantity}`,
          item.note ? `   Note: ${item.note}` : null,
        ]
          .filter(Boolean)
          .join("\n");
      }),

      "────────────────────",
      `Subtotal: ₱${subtotal}`,

      deliveryMethod !== "pickup"
        ? `Delivery Fee: ${
            deliveryFee > 0 ? `₱${deliveryFee}` : "To be confirmed"
          }`
        : null,

      `*TOTAL: ₱${grandTotal}${
        deliveryMethod !== "pickup" && deliveryFee === 0
          ? " + delivery fee"
          : ""
      }*`,

      "",
      `👤 Customer: ${customerName}`,
      customerPhone ? `📱 Contact: ${customerPhone}` : null,
      `🛵 Method: ${deliveryMethod.toUpperCase()}`,

      deliveryMethod !== "pickup"
        ? `📍 Address: ${deliveryAddress}`
        : null,

      `💳 Payment: ${paymentMethod.toUpperCase()}`,
      orderNote ? `📝 Note: ${orderNote}` : null,

      `#MineYu - ${slug?.toUpperCase()}`
    ].filter(Boolean);

    return lines.join("\n");
  };

  // ============================================
  // SEND ORDER
  // ============================================

  
const handleSendOrder = async () => {
  if (!store || cart.length === 0 || isSubmitting) return;

  if (!customerName.trim()) {
    setSendError("Please enter your name.");
    setCheckoutStep(2);
    return;
  }

  if (
    deliveryMethod !== "pickup" &&
    !deliveryAddress.trim()
  ) {
    setSendError("Please enter your complete delivery address.");
    setCheckoutStep(3);
    return;
  }

  if (!store.deliveryMethods.includes(deliveryMethod)) {
    setSendError("Please select a valid delivery method.");
    setCheckoutStep(3);
    return;
  }

  if (
    !store.payments.some(
      (payment) => payment.method === paymentMethod
    )
  ) {
    setSendError("Please select a valid payment method.");
    setCheckoutStep(4);
    return;
  }

  const hasInvalidStock = cart.some((item) => {
    if (
      item.product.stock === undefined ||
      item.product.stock === null
    ) {
      return false;
    }

    return (
      getProductQuantity(item.product.id) >
      item.product.stock
    );
  });

  if (hasInvalidStock) {
    setSendError("Some items exceed the available stock.");
    setCheckoutStep(1);
    return;
  }

  const primaryContact =
    store.contacts.find((contact) => contact.isPrimary) ??
    store.contacts[0];

  const baseUrl = store.messengerUrl || primaryContact?.url;

  if (!baseUrl) {
    setSendError(
      "This store has not configured a Messenger contact yet."
    );
    return;
  }

  setIsSubmitting(true);
  setSendError("");

  // Open a blank tab immediately to avoid popup blocking.
  const messengerWindow = window.open("about:blank", "_blank");

  try {
    const { data, error } = await supabase.rpc(
      "create_store_order",
      {
        p_store_id: store.id,
        p_customer_name: customerName.trim(),
        p_customer_phone: customerPhone.trim() || null,
        p_delivery_method: deliveryMethod,
        p_delivery_address:
          deliveryMethod === "pickup"
            ? null
            : deliveryAddress.trim(),
        p_payment_method: paymentMethod,
        p_subtotal: subtotal,
        p_delivery_fee: deliveryFee,
        p_total: grandTotal,
        p_notes: orderNote.trim() || null,
        p_items: cart.map((item) => {
          const unitPrice =
            item.size?.price ?? item.product.price;

          return {
            product_id: item.product.id,
            product_name: item.product.name,
            size_name: item.size?.sizeName ?? null,
            quantity: item.quantity,
            unit_price: unitPrice,
            subtotal: unitPrice * item.quantity,
            item_note: item.note?.trim() || null,
          };
        }),
      }
    );

    if (error) {
      throw error;
    }

    const savedOrder = Array.isArray(data) ? data[0] : data;

    if (!savedOrder?.id || savedOrder.order_number == null) {
      throw new Error("Order was not saved correctly.");
    }

    // Include the generated order number in the Messenger message.
    const message =
      `${buildMessengerText()}\n\n` +
      `ORDER NUMBER: #${savedOrder.order_number}`;

    const separator = baseUrl.includes("?") ? "&" : "?";

    const targetUrl =
      `${baseUrl}${separator}text=${encodeURIComponent(message)}`;

    if (messengerWindow) {
      messengerWindow.location.href = targetUrl;
    }

    // Copy the order summary.
    try {
      await navigator.clipboard.writeText(message);
      setCopiedOrder(true);

      window.setTimeout(() => {
        setCopiedOrder(false);
      }, 5000);
    } catch {
      setCopiedOrder(false);
    }

    // Clear the cart after a successful database save.
    setCart([]);
    setIsCartOpen(false);
    setCheckoutStep(1);
    setSendError("");

    window.alert(
      `Your order has been saved successfully!\n\nOrder Number: #${savedOrder.order_number}`
    );
  } catch (error) {
    console.error("Order submission error:", error);

    messengerWindow?.close();

    setSendError(
      error instanceof Error
        ? error.message
        : "Something went wrong while saving your order. Please try again."
    );
  } finally {
    setIsSubmitting(false);
  }
};


  // ============================================
  // LOADING
  // ============================================

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-stone-200 border-t-stone-800 rounded-full animate-spin mx-auto" />
          <p className="text-sm text-stone-500 mt-4">
            Loading store...
          </p>
        </div>
      </div>
    );
  }

  // ============================================
  // ERROR / 404
  // ============================================

  if (!store) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-stone-200 flex items-center justify-center text-3xl mb-4">
          🏪
        </div>

        <h1 className="text-xl font-bold text-stone-900">
          {loadError ? "Something went wrong" : "Store not found"}
        </h1>

        <p className="text-sm text-stone-500 mt-1 max-w-xs">
          {loadError ||
            "Check the link you entered. This MineYu store might have moved or doesn't exist yet."}
        </p>
      </div>
    );
  }

  // ============================================
  // MAIN STORE PAGE
  // ============================================

  return (
    <div className="min-h-screen bg-stone-50 pb-28 text-stone-900">
              <img src="/logo.webp" alt="" className="w-20 absolute top-4 left-4 z-10" />

      {/* HERO */}
      <div className="relative h-44 sm:h-56 w-full bg-stone-800 overflow-hidden">
        {store.coverImage ? (
          <img
            src={store.coverImage}
            alt={`${store.name} cover`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className="w-full h-full"
            style={{
              background: `linear-gradient(135deg, ${brandColor}, #1c1917)`,
            }}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        <div className="absolute top-4 right-4">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white ${
              store.status === "active"
                ? "bg-emerald-500/90"
                : store.status === "paused"
                  ? "bg-amber-500/90"
                  : "bg-rose-600/90"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-white" />
            {store.status === "active"
              ? "Open for Orders"
              : store.status === "paused"
                ? "Temporarily Paused"
                : "Closed"}
          </span>
        </div>
      </div>

      {/* STORE HEADER */}
      <div className="max-w-3xl mx-auto px-4 -mt-12 relative z-10">
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-stone-100 border-4 border-white shadow-md overflow-hidden shrink-0 flex items-center justify-center text-2xl font-bold text-stone-400">
              {store.logo ? (
                <img
                  src={store.logo}
                  alt={store.name}
                  className="w-full h-full object-cover bg-black"
                />
              ) : (
                store.name.slice(0, 2).toUpperCase()
              )}
            </div>

            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-start justify-between gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold truncate">
                  {store.name}
                </h1>

                <button
                  onClick={() => setIsInfoOpen(!isInfoOpen)}
                  className="text-xs font-medium px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 shrink-0"
                >
                  {isInfoOpen ? "Hide Info" : "Store Info"}
                </button>
              </div>

              {store.tagline && (
                <p className="text-sm text-stone-600 mt-0.5">
                  {store.tagline}
                </p>
              )}

              <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-2.5 text-xs text-stone-500">
                {(store.barangay || store.city) && (
                  <span>
                    📍 {[store.barangay, store.city]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                )}

                {store.hours && (
                  <span>
                    🕒 {store.hours.open} – {store.hours.close}
                  </span>
                )}

                {store.deliveryMethods.length > 0 && (
                  <span className="capitalize">
                    🛵 {store.deliveryMethods.join(" • ")}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* STORE INFORMATION */}
          {isInfoOpen && (
            <div className="mt-4 pt-4 border-t border-stone-100 grid sm:grid-cols-2 gap-4 text-xs text-stone-600">
              <div>
                <p className="font-semibold text-stone-800 mb-1">
                  Location & Delivery
                </p>

                {store.address && <p>{store.address}</p>}

                {store.googleMapsUrl && (
                  <a
                    href={store.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-1 underline font-medium"
                    style={{ color: brandColor }}
                  >
                    Open in Google Maps →
                  </a>
                )}

                {store.deliveryNote && (
                  <p className="mt-1.5 italic">
                    "{store.deliveryNote}"
                  </p>
                )}
              </div>

              <div>
                <p className="font-semibold text-stone-800 mb-1">
                  Accepted Payments
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {store.payments.map((payment) => (
                    <span
                      key={payment.method}
                      className="px-2 py-0.5 rounded bg-stone-100 uppercase font-medium"
                    >
                      {payment.method}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* PROMOS */}
        {activePromos.length > 0 && (
          <div className="mt-4 space-y-2">
            {activePromos.map((promo) => (
              <div
                key={promo.id}
                className="rounded-xl p-3.5 text-white flex items-center justify-between gap-3 shadow-sm"
                style={{ backgroundColor: brandColor }}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase bg-white/20 px-2 py-0.5 rounded">
                      Promo
                    </span>
                    <h2 className="font-bold text-sm">
                      {promo.title}
                    </h2>
                  </div>

                  <p className="text-xs text-white/90 mt-1">
                    {promo.description}
                  </p>
                </div>

                {promo.code && (
                  <div className="shrink-0 text-right">
                    <span className="text-[10px] uppercase block text-white/80">
                      Code
                    </span>
                    <span className="font-mono font-bold text-xs bg-black/25 px-2.5 py-1 rounded">
                      {promo.code}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SEARCH & CATEGORY FILTER */}
      <div className="sticky top-0 z-20 bg-stone-50/95 backdrop-blur-md border-b border-stone-200/80 mt-5">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search menu in ${store.name}...`}
              className="w-full bg-white border border-stone-200 rounded-xl pl-9 pr-12 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
            />

            <span className="absolute left-3 top-2.5 text-stone-400">
              🔍
            </span>

            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2 text-xs text-stone-400"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => setActiveCategory("All")}
              style={
                activeCategory === "All"
                  ? { backgroundColor: brandColor, color: "#fff" }
                  : undefined
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                activeCategory === "All"
                  ? "shadow-sm"
                  : "bg-white text-stone-600 border border-stone-200"
              }`}
            >
              All (
              {store.products.filter((p) => p.status !== "hidden").length}
              )
            </button>

            {categories.map((category) => (
              <button
                key={category.name}
                onClick={() => setActiveCategory(category.name)}
                style={
                  activeCategory === category.name
                    ? { backgroundColor: brandColor, color: "#fff" }
                    : undefined
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 ${
                  activeCategory === category.name
                    ? "shadow-sm"
                    : "bg-white text-stone-600 border border-stone-200"
                }`}
              >
                {category.icon && <span>{category.icon}</span>}
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* PRODUCT CATALOG */}
      <main className="max-w-3xl mx-auto px-4 mt-5">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-stone-200">
            <p className="text-stone-500 text-sm">
              No items found matching your filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredProducts.map((product) => {
              const qty = getProductQuantity(product.id);

              const isSoldOut =
                product.status === "soldout" ||
                product.stock === 0;

              const hasSizes = Boolean(product.size?.length);

              return (
                <div
                  key={product.id}
                  onClick={() => openProductModal(product)}
                  className={`bg-white rounded-2xl border-2 border-stone-200/80 p-3.5 flex gap-3.5 transition ${
                    isSoldOut || isStoreClosed
                      ? "opacity-60"
                      : "hover:shadow-md cursor-pointer active:scale-[0.99]"
                  }`}
                >
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-stone-100 shrink-0 overflow-hidden">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl text-stone-300">
                        🛍️
                      </div>
                    )}

                    <div className="absolute top-1.5 left-1.5 flex flex-col gap-1">
                      {product.isBestSeller && !isSoldOut && (
                        <span className="bg-amber-400 text-amber-950 text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                          BEST SELLER
                        </span>
                      )}

                      {product.isPromo && !isSoldOut && (
                        <span className="bg-rose-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                          PROMO
                        </span>
                      )}
                    </div>

                    {isSoldOut && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        <span className="text-white text-[11px] font-bold uppercase px-2 py-0.5 bg-black/70 rounded">
                          Sold Out
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-stone-900 text-sm sm:text-base line-clamp-1">
                        {product.name}
                      </h3>

                      {product.description && (
                        <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                          {product.description}
                        </p>
                      )}

                      {hasSizes && (
                        <p className="text-[10px] text-stone-400 mt-1">
                          {product.size?.length} sizes available
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div>
                        {hasSizes ? (
                          <span className="font-extrabold text-base">
                            ₱
                            {Math.min(
                              ...product.size!.map((s) => s.price)
                            )}
                            {" – "}₱
                            {Math.max(
                              ...product.size!.map((s) => s.price)
                            )}
                          </span>
                        ) : (
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-extrabold text-base">
                              ₱{product.price}
                            </span>

                            {product.originalPrice &&
                              product.originalPrice > product.price && (
                                <span className="text-xs text-stone-400 line-through">
                                  ₱{product.originalPrice}
                                </span>
                              )}
                          </div>
                        )}

                        {qty > 0 && (
                          <p className="text-[10px] text-emerald-700 font-semibold">
                            {qty} in cart
                          </p>
                        )}
                      </div>

                      {!isSoldOut && !isStoreClosed && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openProductModal(product);
                          }}
                          style={{ backgroundColor: brandColor }}
                          className="text-white text-xs font-bold px-3.5 py-1.5 rounded-xl shadow-sm"
                        >
                          {hasSizes ? "Choose" : "+ Add"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* FLOATING CART */}
      {totalItems > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-30 px-4">
          <div className="max-w-3xl mx-auto">
            <button
              onClick={openCheckout}
              style={{ backgroundColor: brandColor }}
              className="w-full text-white rounded-2xl p-4 shadow-xl flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="bg-white/20 font-extrabold text-xs px-2.5 py-1 rounded-lg">
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </span>

                <span className="font-bold text-sm">
                  View Your Order
                </span>
              </div>

              <span className="font-extrabold text-base">
                ₱{grandTotal} →
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================
          SELECTED PRODUCT MODAL
      ============================================ */}

      {selectedProduct && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeProductModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedProduct.name} details`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl"
          >
            <div className="relative h-60 sm:h-64 bg-stone-100">
              {selectedProduct.image ? (
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-6xl text-stone-300">
                  🛍️
                </div>
              )}

              <button
                type="button"
                onClick={closeProductModal}
                aria-label="Close product details"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-stone-800 flex items-center justify-center shadow-md"
              >
                ✕
              </button>

              {selectedProduct.isBestSeller && (
                <span className="absolute bottom-3 left-3 bg-amber-400 text-amber-950 text-[10px] font-extrabold px-2.5 py-1 rounded-lg">
                  BEST SELLER
                </span>
              )}

              {selectedProduct.isPromo && (
                <span className="absolute bottom-3 right-3 bg-rose-500 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-lg">
                  PROMO
                </span>
              )}
            </div>

            <div className="p-5 space-y-5">
              <div>
                <p
                  className="text-xs font-bold uppercase tracking-wider mb-1"
                  style={{ color: brandColor }}
                >
                  {selectedProduct.category}
                </p>

                <h2 className="text-2xl font-extrabold">
                  {selectedProduct.name}
                </h2>

                {selectedProduct.description && (
                  <p className="text-sm text-stone-500 mt-2 leading-relaxed">
                    {selectedProduct.description}
                  </p>
                )}
              </div>

              {/* SIZE SELECTOR */}
              {selectedProduct.size &&
                selectedProduct.size.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-bold text-sm text-stone-800">
                        Choose Size
                      </p>

                      <span className="text-xs text-stone-400">
                        Required
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {selectedProduct.size.map((size) => (
                        <button
                          key={size.sizeName}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          style={
                            selectedSize?.sizeName === size.sizeName
                              ? {
                                  borderColor: brandColor,
                                  backgroundColor: `${brandColor}12`,
                                  color: brandColor,
                                }
                              : undefined
                          }
                          className={`flex items-center justify-between p-3 rounded-xl border text-left transition ${
                            selectedSize?.sizeName === size.sizeName
                              ? "border-2"
                              : "border-stone-200"
                          }`}
                        >
                          <span className="text-sm font-semibold">
                            {size.sizeName}
                          </span>

                          <span className="text-sm font-bold">
                            ₱{size.price}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {/* PRICE */}
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold">
                  ₱{getProductPrice(selectedProduct, selectedSize)}
                </span>

                {!selectedProduct.size?.length &&
                  selectedProduct.originalPrice &&
                  selectedProduct.originalPrice > selectedProduct.price && (
                    <span className="text-sm text-stone-400 line-through">
                      ₱{selectedProduct.originalPrice}
                    </span>
                  )}
              </div>

              {/* QUANTITY */}
              <div className="flex items-center justify-between border-t border-stone-100 pt-4">
                <div>
                  <p className="font-bold text-sm">Quantity</p>

                  <p className="text-xs text-stone-400">
                    {selectedProduct.stock == null
                      ? "Unlimited stock"
                      : `${getAvailableStock(selectedProduct)} remaining`}
                  </p>
                </div>

                <div className="flex items-center gap-3 bg-stone-100 rounded-xl p-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((prev) =>
                        Math.max(1, prev - 1)
                      )
                    }
                    disabled={selectedQuantity <= 1}
                    className="w-8 h-8 rounded-lg bg-white font-bold shadow-sm disabled:opacity-40"
                  >
                    −
                  </button>

                  <span className="w-6 text-center font-bold text-sm">
                    {selectedQuantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((prev) =>
                        Math.min(
                          getAvailableStock(selectedProduct),
                          prev + 1
                        )
                      )
                    }
                    disabled={
                      selectedQuantity >=
                      getAvailableStock(selectedProduct)
                    }
                    style={{ backgroundColor: brandColor }}
                    className="w-8 h-8 rounded-lg text-white font-bold shadow-sm disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* ADD TO CART */}
              <button
                type="button"
                onClick={handleAddSelectedProduct}
                disabled={
                  selectedProduct.stock !== undefined &&
                  selectedProduct.stock !== null &&
                  getAvailableStock(selectedProduct) < selectedQuantity
                }
                style={{ backgroundColor: brandColor }}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-sm shadow-md disabled:opacity-40 flex items-center justify-between px-5"
              >
                <span>🛒 Add to Cart</span>

                <span>
                  ₱
                  {getProductPrice(selectedProduct, selectedSize) *
                    selectedQuantity}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================
          MULTI-STEP CHECKOUT MODAL
      ============================================ */}

      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={closeCheckout}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Checkout"
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg max-h-[95vh] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col"
          >
            {/* HEADER */}
            <div className="px-5 py-4 border-b border-stone-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-stone-400 font-bold">
                    {store.name}
                  </p>

                  <h2 className="text-xl font-extrabold">
                    {checkoutStep === 1 && "Your Cart"}
                    {checkoutStep === 2 && "Customer Details"}
                    {checkoutStep === 3 && "Delivery Method"}
                    {checkoutStep === 4 && "Payment Method"}
                    {checkoutStep === 5 && "Review Your Order"}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeCheckout}
                  className="w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center"
                >
                  ✕
                </button>
              </div>

              {/* PROGRESS */}
              <div className="flex gap-1.5 mt-5">
                {[1, 2, 3, 4, 5].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition ${
                      checkoutStep >= step
                        ? "bg-stone-900"
                        : "bg-stone-200"
                    }`}
                  />
                ))}
              </div>

              <div className="flex justify-between mt-2">
                <span className="text-[10px] text-stone-400">
                  Step {checkoutStep} of 5
                </span>

                <span className="text-[10px] font-semibold text-stone-500">
                  {Math.round((checkoutStep / 5) * 100)}% completed
                </span>
              </div>
            </div>

            {/* BODY */}
            <div className="p-5 overflow-y-auto flex-1">

              {/* STEP 1: CART */}
              {checkoutStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-bold text-sm">
                      Selected Products
                    </h3>

                    <p className="text-xs text-stone-500 mt-1">
                      Review your items and adjust quantities.
                    </p>
                  </div>

                  {cart.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-4xl mb-3">🛒</p>
                      <p className="font-bold">Your cart is empty</p>
                      <p className="text-xs text-stone-500 mt-1">
                        Add products before proceeding.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {cart.map((item) => {
                        const price = getProductPrice(
                          item.product,
                          item.size
                        );

                        const key = getCartKey(
                          item.product.id,
                          item.size
                        );

                        return (
                          <div
                            key={key}
                            className="p-3 rounded-2xl border border-stone-200"
                          >
                            <div className="flex gap-3">
                              <div className="w-16 h-16 rounded-xl bg-stone-100 overflow-hidden shrink-0">
                                {item.product.image ? (
                                  <img
                                    src={item.product.image}
                                    alt={item.product.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    🛍️
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm">
                                  {item.product.name}
                                </p>

                                {item.size && (
                                  <p className="text-xs text-stone-500">
                                    {item.size.sizeName}
                                  </p>
                                )}

                                <p className="text-xs font-semibold mt-1">
                                  ₱{price * item.quantity}
                                </p>

                                <p className="text-[10px] text-stone-400">
                                  ₱{price} each
                                </p>
                              </div>

                              <div className="flex items-center gap-2 self-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(
                                      item.product.id,
                                      item.size,
                                      -1
                                    )
                                  }
                                  className="w-7 h-7 rounded-lg bg-stone-100 font-bold"
                                >
                                  −
                                </button>

                                <span className="text-xs font-bold w-4 text-center">
                                  {item.quantity}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      getAvailableStock(item.product) > 0
                                    ) {
                                      updateQuantity(
                                        item.product.id,
                                        item.size,
                                        1
                                      );
                                    }
                                  }}
                                  disabled={
                                    getAvailableStock(item.product) <= 0
                                  }
                                  className="w-7 h-7 rounded-lg bg-stone-100 font-bold disabled:opacity-40"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            <input
                              type="text"
                              value={item.note ?? ""}
                              onChange={(e) =>
                                updateItemNote(
                                  item.product.id,
                                  item.size,
                                  e.target.value
                                )
                              }
                              placeholder="Item note (e.g. Less sugar)"
                              className="w-full mt-3 text-xs bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 outline-none"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex justify-between border-t border-stone-100 pt-4">
                    <span className="text-sm text-stone-500">
                      Subtotal ({totalItems} items)
                    </span>
                    <span className="font-extrabold">
                      ₱{subtotal}
                    </span>
                  </div>
                </div>
              )}

              {/* STEP 2: CUSTOMER DETAILS */}
              {checkoutStep === 2 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-sm font-bold">
                      Who is placing this order?
                    </p>

                    <p className="text-xs text-stone-500 mt-1">
                      Please provide your contact information.
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Full Name *
                    </label>

                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) =>
                        setCustomerName(e.target.value)
                      }
                      placeholder="Enter your full name"
                      className="w-full mt-1.5 border border-stone-200 rounded-xl px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-stone-300"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Mobile Number
                    </label>

                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) =>
                        setCustomerPhone(e.target.value)
                      }
                      placeholder="09XXXXXXXXX"
                      className="w-full mt-1.5 border border-stone-200 rounded-xl px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-stone-300"
                    />
                  </div>

                  <div className="rounded-xl bg-stone-50 p-3 text-xs text-stone-500">
                    Your information will be included in the order message sent to the store.
                  </div>
                </div>
              )}

              {/* STEP 3: DELIVERY */}
              {checkoutStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-sm font-bold">
                      How would you like to receive your order?
                    </p>

                    <p className="text-xs text-stone-500 mt-1">
                      Select your preferred fulfillment method.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {store.deliveryMethods.map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setDeliveryMethod(method)}
                        style={
                          deliveryMethod === method
                            ? {
                                borderColor: brandColor,
                                backgroundColor: `${brandColor}10`,
                              }
                            : undefined
                        }
                        className={`w-full p-4 rounded-xl border-2 flex items-center justify-between text-left ${
                          deliveryMethod === method
                            ? "border-stone-900"
                            : "border-stone-200"
                        }`}
                      >
                        <div>
                          <p className="font-bold text-sm capitalize">
                            {method === "pickup"
                              ? "🏪 Store Pickup"
                              : `🛵 ${method}`}
                          </p>

                          <p className="text-xs text-stone-500 mt-1">
                            {method === "pickup"
                              ? "Pick up your order at the store."
                              : "Have your order delivered to your address."}
                          </p>
                        </div>

                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            deliveryMethod === method
                              ? "border-stone-900"
                              : "border-stone-300"
                          }`}
                        >
                          {deliveryMethod === method && (
                            <span className="w-2.5 h-2.5 rounded-full bg-stone-900" />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>

                  {deliveryMethod !== "pickup" && (
                    <div>
                      <label className="text-xs font-semibold text-stone-600">
                        Complete Delivery Address *
                      </label>

                      <textarea
                        rows={3}
                        value={deliveryAddress}
                        onChange={(e) =>
                          setDeliveryAddress(e.target.value)
                        }
                        placeholder="House number, street, barangay, city, and landmark"
                        className="w-full mt-1.5 border border-stone-200 rounded-xl px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-stone-300"
                      />
                    </div>
                  )}

                  <div className="flex justify-between p-3 rounded-xl bg-stone-50 text-sm">
                    <span className="text-stone-500">
                      Delivery Fee
                    </span>

                    <span className="font-bold">
                      {deliveryMethod === "pickup"
                        ? "FREE"
                        : deliveryFee > 0
                          ? `₱${deliveryFee}`
                          : "To be confirmed"}
                    </span>
                  </div>
                </div>
              )}

              {/* STEP 4: PAYMENT */}
              {checkoutStep === 4 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-sm font-bold">
                      Choose your payment method
                    </p>

                    <p className="text-xs text-stone-500 mt-1">
                      Select how you want to pay for your order.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {store.payments.map((payment) => (
                      <button
                        key={payment.method}
                        type="button"
                        onClick={() =>
                          setPaymentMethod(payment.method)
                        }
                        style={
                          paymentMethod === payment.method
                            ? {
                                borderColor: brandColor,
                                backgroundColor: `${brandColor}10`,
                              }
                            : undefined
                        }
                        className={`w-full p-4 rounded-xl border-2 flex items-center justify-between ${
                          paymentMethod === payment.method
                            ? "border-stone-900"
                            : "border-stone-200"
                        }`}
                      >
                        <span className="font-bold text-sm uppercase">
                          💳 {payment.method}
                        </span>

                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                            paymentMethod === payment.method
                              ? "border-stone-900"
                              : "border-stone-300"
                          }`}
                        >
                          {paymentMethod === payment.method && (
                            <span className="w-2.5 h-2.5 rounded-full bg-stone-900" />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* PAYMENT INFORMATION */}
                  {(() => {
                    const selectedPay = store.payments.find(
                      (payment) =>
                        payment.method === paymentMethod
                    );

                    if (
                      !selectedPay ||
                      (!selectedPay.accountNumber &&
                        !selectedPay.instructions &&
                        !selectedPay.accountName &&
                        !selectedPay.qrImage)
                    ) {
                      return null;
                    }

                    return (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
                        <p className="font-bold text-sm text-amber-900">
                          Payment Instructions
                        </p>

                        {selectedPay.accountName && (
                          <p className="text-sm font-semibold text-amber-900">
                            {selectedPay.accountName}
                          </p>
                        )}

                        {selectedPay.accountNumber && (
                          <p className="font-mono text-sm text-amber-900">
                            {selectedPay.accountNumber}
                          </p>
                        )}

                        {selectedPay.qrImage && (
                          <img
                            src={selectedPay.qrImage}
                            alt={`${selectedPay.method} QR code`}
                            className="w-40 h-40 object-contain bg-white rounded-xl p-2 mx-auto"
                          />
                        )}

                        {selectedPay.instructions && (
                          <p className="text-xs text-amber-800">
                            {selectedPay.instructions}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Additional Order Note
                    </label>

                    <textarea
                      rows={2}
                      value={orderNote}
                      onChange={(e) =>
                        setOrderNote(e.target.value)
                      }
                      placeholder="Optional message to the seller..."
                      className="w-full mt-1.5 border border-stone-200 rounded-xl px-3 py-3 text-sm outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 5: REVIEW */}
              {checkoutStep === 5 && (
                <div className="space-y-5">
                  <div className="text-center py-2">
                    <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 flex items-center justify-center text-2xl">
                      ✓
                    </div>

                    <h3 className="font-extrabold text-lg mt-3">
                      Almost done!
                    </h3>

                    <p className="text-xs text-stone-500 mt-1">
                      Please check your order before sending.
                    </p>
                  </div>

                  {/* ORDER ITEMS */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-sm">
                      Order Items
                    </h4>

                    {cart.map((item) => {
                      const price = getProductPrice(
                        item.product,
                        item.size
                      );

                      return (
                        <div
                          key={getCartKey(
                            item.product.id,
                            item.size
                          )}
                          className="flex justify-between gap-3 text-sm"
                        >
                          <div>
                            <p className="font-semibold">
                              {item.quantity}x {item.product.name}
                            </p>

                            {item.size && (
                              <p className="text-xs text-stone-500">
                                {item.size.sizeName}
                              </p>
                            )}

                            {item.note && (
                              <p className="text-xs text-stone-500 italic">
                                {item.note}
                              </p>
                            )}
                          </div>

                          <span className="font-bold whitespace-nowrap">
                            ₱{price * item.quantity}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* CUSTOMER DETAILS */}
                  <div className="bg-stone-50 rounded-xl p-4 space-y-2">
                    <h4 className="font-bold text-sm mb-2">
                      Customer Details
                    </h4>

                    <div className="flex justify-between gap-3 text-xs">
                      <span className="text-stone-500">Name</span>
                      <span className="font-semibold text-right">
                        {customerName}
                      </span>
                    </div>

                    {customerPhone && (
                      <div className="flex justify-between gap-3 text-xs">
                        <span className="text-stone-500">
                          Contact
                        </span>
                        <span className="font-semibold">
                          {customerPhone}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between gap-3 text-xs">
                      <span className="text-stone-500">Method</span>
                      <span className="font-semibold capitalize">
                        {deliveryMethod}
                      </span>
                    </div>

                    {deliveryMethod !== "pickup" && (
                      <div className="text-xs">
                        <p className="text-stone-500">Address</p>
                        <p className="font-semibold mt-1">
                          {deliveryAddress}
                        </p>
                      </div>
                    )}

                    <div className="flex justify-between gap-3 text-xs">
                      <span className="text-stone-500">Payment</span>
                      <span className="font-semibold uppercase">
                        {paymentMethod}
                      </span>
                    </div>

                    {orderNote && (
                      <div className="border-t border-stone-200 pt-2">
                        <p className="text-xs text-stone-500">
                          Order Note
                        </p>
                        <p className="text-xs mt-1">
                          {orderNote}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* TOTALS */}
                  <div className="border-t border-stone-200 pt-4 space-y-2">
                    <div className="flex justify-between text-sm text-stone-500">
                      <span>Subtotal</span>
                      <span>₱{subtotal}</span>
                    </div>

                    {deliveryMethod !== "pickup" && (
                      <div className="flex justify-between text-sm text-stone-500">
                        <span>Delivery Fee</span>
                        <span>
                          {deliveryFee > 0
                            ? `₱${deliveryFee}`
                            : "To be confirmed"}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-lg font-extrabold">
                      <span>Total</span>

                      <span>
                        ₱{grandTotal}
                        {deliveryMethod !== "pickup" &&
                          deliveryFee === 0 &&
                          " + delivery fee"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* ERROR MESSAGE */}
              {sendError && (
                <p
                  role="alert"
                  className="mt-4 text-xs text-rose-600 bg-rose-50 p-3 rounded-xl"
                >
                  {sendError}
                </p>
              )}
            </div>

            {/* FOOTER */}
            <div className="p-5 border-t border-stone-100 bg-stone-50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-stone-500">
                  {totalItems}{" "}
                  {totalItems === 1 ? "item" : "items"}
                </span>

                <span className="font-extrabold text-lg">
                  ₱{grandTotal}
                </span>
              </div>

              <div className="flex gap-2">
                {checkoutStep > 1 && (
                  <button
                    type="button"
                    onClick={previousCheckoutStep}
                    className="px-5 py-3.5 rounded-xl border border-stone-200 bg-white text-sm font-bold"
                  >
                    ← Back
                  </button>
                )}

                {checkoutStep < 5 ? (
                  <button
                    type="button"
                    onClick={nextCheckoutStep}
                    disabled={
                      checkoutStep === 1 && cart.length === 0
                    }
                    style={{ backgroundColor: brandColor }}
                    className="flex-1 py-3.5 rounded-xl text-white font-bold text-sm disabled:opacity-40"
                  >
                    {checkoutStep === 1
                      ? "Continue to Details →"
                      : checkoutStep === 2
                        ? "Continue to Delivery →"
                        : checkoutStep === 3
                          ? "Continue to Payment →"
                          : "Review Order →"}
                  </button>
                ) : (
                  <button
  type="button"
  onClick={handleSendOrder}
  disabled={isSubmitting}
>
  {isSubmitting ? "Saving Order..." : "Send Order"}
</button>
                )}
              </div>

              {checkoutStep === 5 && (
                <p className="text-center text-[10px] text-stone-400 mt-3">
                  Your order details will be prepared in Messenger.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COPIED ORDER FEEDBACK */}
      {copiedOrder && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] bg-stone-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold">
          ✓ Order summary copied!
        </div>
      )}
    </div>
  );
}

export default StorePage;

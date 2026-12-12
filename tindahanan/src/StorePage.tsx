
import { useState, useMemo, useEffect } from "react";
import { useParams } from "react-router";
import { getStoreBySlug } from "./helper/GetStoreBySlug";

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
  const store: Store | undefined = slug ? getStoreBySlug(slug) : undefined;

  // ============================================
  // STATE
  // ============================================

  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrderSummaryOpen, setIsOrderSummaryOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<Sizes | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  // Checkout
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<StorePayment["method"]>("gcash");

  const [sendError, setSendError] = useState("");
  const [copiedOrder, setCopiedOrder] = useState(false);

  // Automatically initialize checkout defaults when store changes.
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

  // Each variation has its own cart entry.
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

    return Math.max(0, product.stock - getProductQuantity(product.id));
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
        (item) =>
          getCartKey(item.product.id, item.size) === key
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
          if (
            getCartKey(item.product.id, item.size) !== key
          ) {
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
      getProductPrice(item.product, item.size) *
        item.quantity,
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
    ].filter(Boolean);

    return lines.join("\n");
  };

  // ============================================
  // SEND ORDER
  // ============================================

  const handleSendOrder = async () => {
    if (!store || cart.length === 0) return;

    if (!customerName.trim()) {
      setSendError("Please enter your name.");
      return;
    }

    if (
      deliveryMethod !== "pickup" &&
      !deliveryAddress.trim()
    ) {
      setSendError("Please enter your complete delivery address.");
      return;
    }

    if (!store.deliveryMethods.includes(deliveryMethod)) {
      setSendError("Please select a valid delivery method.");
      return;
    }

    if (
      !store.payments.some(
        (payment) => payment.method === paymentMethod
      )
    ) {
      setSendError("Please select a valid payment method.");
      return;
    }

    // Validate stock again before sending.
    const hasInvalidStock = cart.some((item) => {
      if (
        item.product.stock === undefined ||
        item.product.stock === null
      ) {
        return false;
      }

      return getProductQuantity(item.product.id) >
        item.product.stock;
    });

    if (hasInvalidStock) {
      setSendError("Some items exceed the available stock.");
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

    const message = buildMessengerText();

    const separator = baseUrl.includes("?") ? "&" : "?";

    const targetUrl =
      `${baseUrl}${separator}text=${encodeURIComponent(message)}`;

    // Open Messenger immediately to avoid popup blockers.
    window.open(
      targetUrl,
      "_blank",
      "noopener,noreferrer"
    );

    setSendError("");
    setIsOrderSummaryOpen(false);
    setIsCartOpen(false);

    try {
      await navigator.clipboard.writeText(message);
      setCopiedOrder(true);

      window.setTimeout(() => {
        setCopiedOrder(false);
      }, 5000);
    } catch {
      setCopiedOrder(false);
    }
  };

  // ============================================
  // 404
  // ============================================

  if (!store) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-stone-200 flex items-center justify-center text-3xl mb-4">
          🏪
        </div>

        <h1 className="text-xl font-bold text-stone-900">
          Store not found
        </h1>

        <p className="text-sm text-stone-500 mt-1 max-w-xs">
          Check the link you entered. This Tindahanan shop might
          have moved or doesn't exist yet.
        </p>
      </div>
    );
  }

  // ============================================
  // MAIN STORE PAGE
  // ============================================

  return (
    <div className="min-h-screen bg-stone-50 pb-28 text-stone-900">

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
                  className="w-full h-full object-cover"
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
              All ({store.products.filter((p) => p.status !== "hidden").length})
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

              const hasSizes =
                Boolean(product.size?.length);

              return (
                <div
                  key={product.id}
                  onClick={() => openProductModal(product)}
                  className={`bg-white rounded-2xl border border-stone-200/80 p-3.5 flex gap-3.5 transition ${
                    isSoldOut || isStoreClosed
                      ? "opacity-60"
                      : "hover:shadow-md cursor-pointer active:scale-[0.99]"
                  }`}
                >
                  {/* IMAGE */}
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

                  {/* DETAILS */}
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
                          <div>
                            <span className="font-extrabold text-base">
                              ₱{Math.min(...product.size!.map((s) => s.price))}
                              {" – "}
                              ₱{Math.max(...product.size!.map((s) => s.price))}
                            </span>
                          </div>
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
              onClick={() => setIsCartOpen(true)}
              style={{ backgroundColor: brandColor }}
              className="w-full text-white rounded-2xl p-4 shadow-xl flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="bg-white/20 font-extrabold text-xs px-2.5 py-1 rounded-lg">
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </span>

                <span className="font-bold text-sm">
                  View Order Summary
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
                  <p className="font-bold text-sm">
                    Quantity
                  </p>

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
                <span className="flex items-center gap-2">
                  🛒 Add to Cart
                </span>

                <span>
                  ₱{getProductPrice(selectedProduct, selectedSize) * selectedQuantity}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================
          CART DRAWER
      ============================================ */}

      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsCartOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          >

            {/* HEADER */}
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-lg">
                  Your Order
                </h2>

                <p className="text-xs text-stone-500">
                  Direct order to {store.name}
                </p>
              </div>

              <button
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {/* BODY */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">

              {/* CART ITEMS */}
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
                      className="bg-stone-50 rounded-xl p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">

                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm">
                            {item.product.name}
                          </p>

                          {item.size && (
                            <p className="text-xs text-stone-500">
                              Size: {item.size.sizeName}
                            </p>
                          )}

                          <p className="text-xs text-stone-500 mt-0.5">
                            ₱{price} × {item.quantity} ={" "}
                            <span className="font-semibold text-stone-800">
                              ₱{price * item.quantity}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.product.id,
                                item.size,
                                -1
                              )
                            }
                            className="w-7 h-7 rounded-lg bg-white border border-stone-200 font-bold"
                          >
                            −
                          </button>

                          <span className="text-xs font-bold w-4 text-center">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() => {
                              if (getAvailableStock(item.product) <= 0) {
                                return;
                              }

                              updateQuantity(
                                item.product.id,
                                item.size,
                                1
                              );
                            }}
                            disabled={
                              getAvailableStock(item.product) <= 0
                            }
                            className="w-7 h-7 rounded-lg bg-white border border-stone-200 font-bold disabled:opacity-40"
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
                        placeholder="Item note (e.g. Less sugar)..."
                        className="w-full text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>

              {/* CUSTOMER DETAILS */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <h3 className="font-bold text-sm">
                  Customer Details
                </h3>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Name *"
                    className="w-full text-sm border border-stone-200 rounded-xl px-3 py-2 focus:outline-none"
                  />

                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="w-full text-sm border border-stone-200 rounded-xl px-3 py-2 focus:outline-none"
                  />
                </div>

                {/* DELIVERY */}
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Delivery / Pickup Method
                  </label>

                  <div className="flex flex-wrap gap-2">
                    {store.deliveryMethods.map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setDeliveryMethod(method)}
                        style={
                          deliveryMethod === method
                            ? {
                                backgroundColor: brandColor,
                                color: "#fff",
                              }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase border ${
                          deliveryMethod === method
                            ? "border-transparent"
                            : "bg-white border-stone-200"
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {deliveryMethod !== "pickup" && (
                  <textarea
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Complete Delivery Address & Landmark *"
                    className="w-full text-sm border border-stone-200 rounded-xl px-3 py-2 focus:outline-none"
                  />
                )}

                {/* PAYMENT */}
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Payment Method
                  </label>

                  <div className="flex flex-wrap gap-2">
                    {store.payments.map((payment) => (
                      <button
                        key={payment.method}
                        type="button"
                        onClick={() => setPaymentMethod(payment.method)}
                        style={
                          paymentMethod === payment.method
                            ? {
                                backgroundColor: brandColor,
                                color: "#fff",
                              }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase border ${
                          paymentMethod === payment.method
                            ? "border-transparent"
                            : "bg-white border-stone-200"
                        }`}
                      >
                        {payment.method}
                      </button>
                    ))}
                  </div>

                  {/* PAYMENT ACCOUNT */}
                  {(() => {
                    const selectedPay = store.payments.find(
                      (payment) => payment.method === paymentMethod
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
                      <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 space-y-2">

                        {selectedPay.accountName && (
                          <p className="font-semibold">
                            {selectedPay.accountName}
                          </p>
                        )}

                        {selectedPay.accountNumber && (
                          <p className="font-mono">
                            {selectedPay.accountNumber}
                          </p>
                        )}

                        {selectedPay.qrImage && (
                          <img
                            src={selectedPay.qrImage}
                            alt={`${selectedPay.method} QR code`}
                            className="w-36 h-36 object-contain bg-white rounded-lg"
                          />
                        )}

                        {selectedPay.instructions && (
                          <p className="text-amber-700">
                            {selectedPay.instructions}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* ORDER NOTE */}
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Optional note to seller..."
                  className="w-full text-sm border border-stone-200 rounded-xl px-3 py-2 focus:outline-none"
                />
              </div>
            </div>

            {/* FOOTER */}
            <div className="p-5 border-t border-stone-100 bg-stone-50 space-y-3">

              <div className="space-y-1 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₱{subtotal}</span>
                </div>

                {deliveryMethod !== "pickup" && (
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span>
                      {deliveryFee > 0
                        ? `₱${deliveryFee}`
                        : "TBD"}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-base font-extrabold text-stone-900 pt-1">
                  <span>Total</span>
                  <span>
                    ₱{grandTotal}
                    {deliveryMethod !== "pickup" && deliveryFee === 0
                      ? " + delivery fee"
                      : ""}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSendError("");
                  setIsOrderSummaryOpen(true);
                }}
                disabled={cart.length === 0}
                style={{ backgroundColor: brandColor }}
                className="w-full py-3.5 px-5 rounded-2xl text-white font-bold text-sm shadow-md disabled:opacity-40 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  🧾 Review Order
                </span>

                <span>
                  ₱{grandTotal} →
                </span>
              </button>

              {sendError && (
                <p role="alert" className="text-center text-xs text-rose-600">
                  {sendError}
                </p>
              )}

              {copiedOrder && (
                <p className="text-center text-[11px] text-emerald-700">
                  ✓ Order summary copied!
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================
          ORDER SUMMARY MODAL
      ============================================ */}

      {isOrderSummaryOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsOrderSummaryOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-summary-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col"
          >

            {/* HEADER */}
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-stone-400">
                  Almost there
                </p>

                <h2
                  id="order-summary-title"
                  className="text-xl font-extrabold"
                >
                  Order Summary
                </h2>

                <p className="text-xs text-stone-500">
                  Review your order before sending.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOrderSummaryOpen(false)}
                className="w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {/* BODY */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">

              {/* ITEMS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">
                    Items ({totalItems})
                  </h3>

                  <button
                    type="button"
                    onClick={() => setIsOrderSummaryOpen(false)}
                    className="text-xs font-semibold underline"
                    style={{ color: brandColor }}
                  >
                    Edit order
                  </button>
                </div>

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
                      className="flex items-start gap-3 py-2 border-b border-stone-100 last:border-0"
                    >
                      <div className="w-12 h-12 rounded-xl bg-stone-100 overflow-hidden shrink-0">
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
                        <p className="font-semibold text-sm">
                          {item.product.name}
                        </p>

                        {item.size && (
                          <p className="text-xs text-stone-500">
                            Size: {item.size.sizeName}
                          </p>
                        )}

                        <p className="text-xs text-stone-500">
                          ₱{price} × {item.quantity}
                        </p>

                        {item.note && (
                          <p className="text-xs text-stone-500 italic mt-0.5">
                            Note: {item.note}
                          </p>
                        )}
                      </div>

                      <p className="font-bold text-sm">
                        ₱{price * item.quantity}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* CUSTOMER DETAILS */}
              <div className="rounded-2xl bg-stone-50 p-4 space-y-2">
                <h3 className="font-bold text-sm mb-2">
                  Customer & Fulfillment
                </h3>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-stone-500">Name</span>
                  <span className="font-semibold text-right">
                    {customerName || "Not provided"}
                  </span>
                </div>

                {customerPhone && (
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-stone-500">Mobile</span>
                    <span className="font-semibold text-right">
                      {customerPhone}
                    </span>
                  </div>
                )}

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-stone-500">Method</span>
                  <span className="font-semibold capitalize">
                    {deliveryMethod}
                  </span>
                </div>

                {deliveryMethod !== "pickup" && deliveryAddress && (
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-stone-500">Address</span>
                    <span className="font-semibold text-right max-w-[65%]">
                      {deliveryAddress}
                    </span>
                  </div>
                )}

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-stone-500">Payment</span>
                  <span className="font-semibold uppercase">
                    {paymentMethod}
                  </span>
                </div>

                {orderNote && (
                  <div className="pt-2 border-t border-stone-200">
                    <p className="text-xs text-stone-500">
                      Order note
                    </p>

                    <p className="text-sm">
                      {orderNote}
                    </p>
                  </div>
                )}
              </div>

              {/* TOTALS */}
              <div className="space-y-2 border-t border-stone-100 pt-4">
                <div className="flex justify-between text-sm text-stone-600">
                  <span>Subtotal</span>
                  <span>₱{subtotal}</span>
                </div>

                {deliveryMethod !== "pickup" && (
                  <div className="flex justify-between text-sm text-stone-600">
                    <span>Delivery Fee</span>
                    <span>
                      {deliveryFee > 0
                        ? `₱${deliveryFee}`
                        : "To be confirmed"}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center text-lg font-extrabold pt-2 border-t border-dashed border-stone-200">
                  <span>Total</span>

                  <span>
                    ₱{grandTotal}
                    {deliveryMethod !== "pickup" && deliveryFee === 0
                      ? " + delivery fee"
                      : ""}
                  </span>
                </div>
              </div>

              {/* VALIDATION */}
              {(!customerName.trim() ||
                (deliveryMethod !== "pickup" &&
                  !deliveryAddress.trim())) && (
                <div
                  role="alert"
                  className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800"
                >
                  {!customerName.trim() && (
                    <p>• Please enter your name.</p>
                  )}

                  {deliveryMethod !== "pickup" &&
                    !deliveryAddress.trim() && (
                      <p>
                        • Please enter your complete delivery address.
                      </p>
                    )}
                </div>
              )}

              {sendError && (
                <p role="alert" className="text-xs text-rose-600">
                  {sendError}
                </p>
              )}
            </div>

            {/* FOOTER */}
            <div className="p-5 border-t border-stone-100 bg-stone-50 space-y-3">
              <button
                type="button"
                onClick={handleSendOrder}
                disabled={
                  !customerName.trim() ||
                  cart.length === 0 ||
                  !store.deliveryMethods.includes(deliveryMethod) ||
                  !store.payments.some(
                    (payment) => payment.method === paymentMethod
                  ) ||
                  (deliveryMethod !== "pickup" &&
                    !deliveryAddress.trim())
                }
                style={{ backgroundColor: brandColor }}
                className="w-full py-3.5 px-5 rounded-2xl text-white font-bold text-sm shadow-md disabled:opacity-40 flex items-center justify-center gap-3"
              >
                <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
                  💬
                </span>

                Confirm & Send via Messenger

                <span>→</span>
              </button>

              <p className="text-center text-[10px] text-stone-400">
                Your order details will be prepared in a Messenger
                conversation with this store.
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default StorePage;

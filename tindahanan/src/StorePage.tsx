import { useState, useMemo } from "react"
import { useParams } from "react-router"
import { getStoreBySlug } from "./helper/GetStoreBySlug"
import type {
  Store,
  Product,
  CartItem,
  DeliveryMethod,
  StorePayment,
} from "./types"

function StorePage() {
  const { slug } = useParams<{ slug: string }>()
  const store: Store | undefined = slug ? getStoreBySlug(slug) : undefined

  // UI & Filter State
  const [activeCategory, setActiveCategory] = useState<string>("All")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [cart, setCart] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false)
  const [isOrderSummaryOpen, setIsOrderSummaryOpen] = useState<boolean>(false)
  const [isInfoOpen, setIsInfoOpen] = useState<boolean>(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [selectedQuantity, setSelectedQuantity] = useState<number>(1)

  // Checkout Form State
  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("pickup")
  const [deliveryAddress, setDeliveryAddress] = useState("")
  const [orderNote, setOrderNote] = useState("")
  const [paymentMethod, setPaymentMethod] =
    useState<StorePayment["method"]>("gcash")
  const [copiedOrder, setCopiedOrder] = useState(false)
  const [sendError, setSendError] = useState("")

  // Derive categories from explicit store.categories OR fallback to unique product categories
  const categories = useMemo(() => {
    if (!store) return []
    if (store.categories && store.categories.length > 0) {
      return store.categories
        .filter((c) => c.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
        .map((c) => ({ name: c.name, icon: c.icon }))
    }
    const uniqueNames = Array.from(
      new Set(store.products.map((p) => p.category))
    )
    return uniqueNames.map((name) => ({ name, icon: undefined }))
  }, [store])

  // Filter visible products (exclude "hidden")
  const filteredProducts = useMemo(() => {
    if (!store) return []
    return store.products
      .filter((p) => p.status !== "hidden")
      .filter((p) =>
        activeCategory === "All" ? true : p.category === activeCategory
      )
      .filter((p) =>
        searchQuery.trim() === ""
          ? true
          : p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
  }, [store, activeCategory, searchQuery])

  // Active promos
  const activePromos = useMemo(() => {
    if (!store?.promos) return []
    return store.promos.filter((p) => p.isActive)
  }, [store])

  // Cart Helpers
  const getItemQuantity = (productId: string) =>
    cart.find((item) => item.product.id === productId)?.quantity ?? 0

  const addToCart = (product: Product, quantity: number = 1) => {
    if (
      product.status === "soldout" ||
      product.stock === 0 ||
      store?.status !== "active" ||
      quantity < 1
    ) return

    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id)
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + quantity }
            : i
        )
      }
      return [...prev, { product, quantity }]
    })
  }

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  const updateItemNote = (productId: string, note: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, note } : item
      )
    )
  }

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  )
  const deliveryFee =
    deliveryMethod === "pickup" ? 0 : (store?.deliveryFee ?? 0)
  const grandTotal = subtotal + deliveryFee

  // Format Messenger Order Text
  const buildMessengerText = () => {
    if (!store) return ""
    const lines = [
      `🛒 *NEW ORDER — ${store.name.toUpperCase()}*`,
      `────────────────────`,
      ...cart.map(
        (item, idx) =>
          `${idx + 1}. ${item.quantity}x ${item.product.name} — ₱${
            item.product.price * item.quantity
          }${item.note ? `\n   _Note: ${item.note}_` : ""}`
      ),
      `────────────────────`,
      `Subtotal: ₱${subtotal}`,
      deliveryMethod !== "pickup" && deliveryFee > 0
        ? `Delivery Fee: ₱${deliveryFee}`
        : null,
      `*TOTAL: ₱${grandTotal}*`,
      ``,
      `👤 *Customer:* ${customerName || "N/A"}`,
      customerPhone ? `📱 *Contact:* ${customerPhone}` : null,
      `🛵 *Method:* ${deliveryMethod.toUpperCase()}`,
      deliveryMethod !== "pickup" && deliveryAddress
        ? `📍 *Address:* ${deliveryAddress}`
        : null,
      `💳 *Payment:* ${paymentMethod.toUpperCase()}`,
      orderNote ? `📝 *Note:* ${orderNote}` : null,
    ].filter(Boolean)

    return lines.join("\n")
  }

  const handleSendOrder = async () => {
    if (!store || cart.length === 0 || !customerName.trim()) return
    if (deliveryMethod !== "pickup" && !deliveryAddress.trim()) return

    const primaryContact =
      store.contacts.find((c) => c.isPrimary) || store.contacts[0]
    const baseUrl = store.messengerUrl || primaryContact?.url

    if (!baseUrl) {
      setSendError("This store has not configured a Messenger contact yet.")
      return
    }

    const message = buildMessengerText()
    const separator = baseUrl.includes("?") ? "&" : "?"
    const targetUrl = `${baseUrl}${separator}text=${encodeURIComponent(message)}`

    // Open Messenger before awaiting clipboard access to avoid popup blockers.
    window.open(targetUrl, "_blank", "noopener,noreferrer")
    setSendError("")
    setIsOrderSummaryOpen(false)
    setIsCartOpen(false)

    try {
      await navigator.clipboard.writeText(message)
      setCopiedOrder(true)
      window.setTimeout(() => setCopiedOrder(false), 5000)
    } catch {
      // The Messenger link still opens; the customer can copy the order manually if needed.
      setCopiedOrder(false)
    }
  }

  // 404 Not Found State
  if (!store) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-stone-200 flex items-center justify-center text-3xl mb-4">
          🏪
        </div>
        <h1 className="text-xl font-bold text-stone-900">Store not found</h1>
        <p className="text-sm text-stone-500 mt-1 max-w-xs">
          Check the link you entered—this Tindahanan shop might have moved or
          doesn&apos;t exist yet.
        </p>
      </div>
    )
  }

  const brandColor = store.color || "#0d4d2e"
  const isStoreClosed = store.status !== "active"

  return (
    <div className="min-h-screen bg-stone-50 pb-28 text-stone-900">
      {/* 1. HERO / COVER BANNER */}
      <div className="relative h-44 sm:h-56 w-full bg-stone-800 overflow-hidden">
        {store.coverImage ? (
          <img
            src={store.coverImage}
            alt={`${store.name} cover`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className="w-full h-full opacity-90"
            style={{
              background: `linear-gradient(135deg, ${brandColor}, #1c1917)`,
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        {/* Store Status Badge */}
        <div className="absolute top-4 right-4">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shadow-sm backdrop-blur-md ${
              store.status === "active"
                ? "bg-emerald-500/90 text-white"
                : store.status === "paused"
                ? "bg-amber-500/90 text-white"
                : "bg-rose-600/90 text-white"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            {store.status === "active"
              ? "Open for Orders"
              : store.status === "paused"
              ? "Temporarily Paused"
              : "Closed"}
          </span>
        </div>
      </div>

      {/* 2. STORE HEADER CARD */}
      <div className="max-w-3xl mx-auto px-4 -mt-12 relative z-10">
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-4 sm:p-6">
          <div className="flex items-start gap-4">
            {/* Store Logo */}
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

            {/* Store Title & Meta */}
            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-start justify-between gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900 truncate">
                  {store.name}
                </h1>
                <button
                  onClick={() => setIsInfoOpen(!isInfoOpen)}
                  className="text-xs font-medium px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 shrink-0 transition"
                >
                  {isInfoOpen ? "Hide Info" : "Store Info"}
                </button>
              </div>

              {store.tagline && (
                <p className="text-sm text-stone-600 mt-0.5">{store.tagline}</p>
              )}

              {/* Quick Meta Pills */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5 text-xs text-stone-500">
                {(store.barangay || store.city) && (
                  <span className="inline-flex items-center gap-1">
                    📍 {[store.barangay, store.city].filter(Boolean).join(", ")}
                  </span>
                )}
                {store.hours && (
                  <span className="inline-flex items-center gap-1">
                    🕒 {store.hours.open} – {store.hours.close}
                  </span>
                )}
                {store.deliveryMethods.length > 0 && (
                  <span className="inline-flex items-center gap-1 capitalize">
                    🛵 {store.deliveryMethods.join(" • ")}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Expandable Store Info Drawer (Payments, Full Address, Delivery Note) */}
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
                    className="inline-block mt-1 font-medium underline"
                    style={{ color: brandColor }}
                  >
                    Open in Google Maps →
                  </a>
                )}
                {store.deliveryNote && (
                  <p className="mt-1.5 text-stone-500 italic">
                    “{store.deliveryNote}”
                  </p>
                )}
              </div>

              <div>
                <p className="font-semibold text-stone-800 mb-1">
                  Accepted Payments
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {store.payments.map((pay, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-medium uppercase"
                    >
                      {pay.method}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. ACTIVE PROMO BANNER */}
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
                    <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                      Promo
                    </span>
                    <h2 className="font-bold text-sm">{promo.title}</h2>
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
                    <span className="font-mono font-bold text-xs bg-black/25 px-2.5 py-1 rounded border border-white/20">
                      {promo.code}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. STICKY SEARCH & CATEGORY TABS */}
      <div className="sticky top-0 z-20 bg-stone-50/95 backdrop-blur-md border-b border-stone-200/80 mt-5">
        <div className="max-w-3xl mx-auto px-4 py-3 space-y-3">
          {/* Search Input */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search menu in ${store.name}...`}
              className="w-full bg-white border border-stone-200 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-stone-300"
            />
            <span className="absolute left-3 top-2.5 text-stone-400 text-sm">
              🔍
            </span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2 text-xs text-stone-400 hover:text-stone-600"
              >
                Clear
              </button>
            )}
          </div>

          {/* Horizontal Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => setActiveCategory("All")}
              style={
                activeCategory === "All"
                  ? { backgroundColor: brandColor, color: "#fff" }
                  : undefined
              }
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                activeCategory === "All"
                  ? "shadow-sm"
                  : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-100"
              }`}
            >
              All ({store.products.filter((p) => p.status !== "hidden").length})
            </button>

            {categories.map((cat) => (
              <button
                key={cat.name}
                onClick={() => setActiveCategory(cat.name)}
                style={
                  activeCategory === cat.name
                    ? { backgroundColor: brandColor, color: "#fff" }
                    : undefined
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                  activeCategory === cat.name
                    ? "shadow-sm"
                    : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-100"
                }`}
              >
                {cat.icon && <span>{cat.icon}</span>}
                <span>{cat.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. PRODUCT CATALOG GRID */}
      <main className="max-w-3xl mx-auto px-4 mt-5">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-stone-200/70">
            <p className="text-stone-500 text-sm">
              No items found matching your filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredProducts.map((product) => {
              const qty = getItemQuantity(product.id)
              const isSoldOut =
                product.status === "soldout" || product.stock === 0

              return (
                <div
                  key={product.id}
                  role="button"
                  tabIndex={isSoldOut || isStoreClosed ? -1 : 0}
                  aria-label={`View ${product.name} details`}
                  onClick={() => {
                    if (isSoldOut || isStoreClosed) return
                    setSelectedProduct(product)
                    setSelectedQuantity(1)
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !isSoldOut && !isStoreClosed) {
                      e.preventDefault()
                      setSelectedProduct(product)
                      setSelectedQuantity(1)
                    }
                  }}
                  className={`bg-white rounded-2xl border border-stone-200/80 p-3.5 flex gap-3.5 transition ${
                    isSoldOut ? "opacity-60" : "hover:shadow-md cursor-pointer active:scale-[0.99]"
                  }`}
                >
                  {/* Product Image */}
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

                    {/* Badges */}
                    <div className="absolute top-1.5 left-1.5 flex flex-col gap-1">
                      {product.isBestSeller && !isSoldOut && (
                        <span className="bg-amber-400 text-amber-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded shadow-sm">
                          BEST SELLER
                        </span>
                      )}
                      {product.isPromo && !isSoldOut && (
                        <span className="bg-rose-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded shadow-sm">
                          PROMO
                        </span>
                      )}
                    </div>

                    {isSoldOut && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                        <span className="text-white text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 bg-black/70 rounded">
                          Sold Out
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Product Details & Add Button */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-stone-900 text-sm sm:text-base leading-snug line-clamp-1">
                        {product.name}
                      </h3>
                      {product.description && (
                        <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                          {product.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-1">
                      {/* Price */}
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-extrabold text-base text-stone-900">
                          ₱{product.price}
                        </span>
                        {product.originalPrice &&
                          product.originalPrice > product.price && (
                            <span className="text-xs text-stone-400 line-through">
                              ₱{product.originalPrice}
                            </span>
                          )}
                      </div>

                      {/* Add / Stepper Controls */}
                      {!isSoldOut && !isStoreClosed && (
                        <div>
                          {qty === 0 ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                addToCart(product)
                              }}
                              style={{ backgroundColor: brandColor }}
                              className="text-white text-xs font-bold px-3.5 py-1.5 rounded-xl shadow-sm active:scale-95 transition"
                            >
                              + Add
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 bg-stone-100 rounded-xl p-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  updateQuantity(product.id, -1)
                                }}
                                className="w-6 h-6 rounded-lg bg-white text-stone-700 font-bold text-sm shadow-sm flex items-center justify-center"
                              >
                                −
                              </button>
                              <span className="text-xs font-bold w-4 text-center">
                                {qty}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  updateQuantity(product.id, 1)
                                }}
                                style={{ backgroundColor: brandColor }}
                                className="w-6 h-6 rounded-lg text-white font-bold text-sm shadow-sm flex items-center justify-center"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* 5. FLOATING BOTTOM CART BAR */}
      {totalItems > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-30 px-4">
          <div className="max-w-3xl mx-auto">
            <button
              onClick={() => setIsCartOpen(true)}
              style={{ backgroundColor: brandColor }}
              className="w-full text-white rounded-2xl p-4 shadow-xl flex items-center justify-between active:scale-[0.99] transition"
            >
              <div className="flex items-center gap-3">
                <span className="bg-white/20 font-extrabold text-xs px-2.5 py-1 rounded-lg">
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </span>
                <span className="font-bold text-sm">View Order Summary</span>
              </div>
              <span className="font-extrabold text-base">₱{subtotal} →</span>
            </button>
          </div>
        </div>
      )}


      {/* 6. SELECTED PRODUCT MODAL */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedProduct.name} details`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200"
          >
            {/* Product Image */}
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
                aria-label="Close product details"
                onClick={() => setSelectedProduct(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur text-stone-800 flex items-center justify-center shadow-md hover:bg-white transition"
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

            {/* Product Details */}
            <div className="p-5 space-y-5">
              <div>
                <p
                  className="text-xs font-bold uppercase tracking-wider mb-1"
                  style={{ color: brandColor }}
                >
                  {selectedProduct.category}
                </p>
                <h2 className="text-2xl font-extrabold text-stone-900">
                  {selectedProduct.name}
                </h2>
                {selectedProduct.description && (
                  <p className="text-sm text-stone-500 mt-2 leading-relaxed">
                    {selectedProduct.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-stone-900">
                  ₱{selectedProduct.price}
                </span>
                {selectedProduct.originalPrice &&
                  selectedProduct.originalPrice > selectedProduct.price && (
                    <span className="text-sm text-stone-400 line-through">
                      ₱{selectedProduct.originalPrice}
                    </span>
                  )}
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center justify-between border-t border-stone-100 pt-4">
                <div>
                  <p className="font-bold text-sm text-stone-800">Quantity</p>
                  <p className="text-xs text-stone-400">Choose how many you want</p>
                </div>
                <div className="flex items-center gap-3 bg-stone-100 rounded-xl p-1.5">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setSelectedQuantity((prev) => Math.max(1, prev - 1))}
                    disabled={selectedQuantity <= 1}
                    className="w-8 h-8 rounded-lg bg-white text-stone-700 font-bold shadow-sm disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-bold text-sm tabular-nums">
                    {selectedQuantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setSelectedQuantity((prev) => prev + 1)}
                    className="w-8 h-8 rounded-lg text-white font-bold shadow-sm"
                    style={{ backgroundColor: brandColor }}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Add to Cart */}
              <button
                type="button"
                onClick={() => {
                  addToCart(selectedProduct, selectedQuantity)
                  setSelectedProduct(null)
                }}
                style={{ backgroundColor: brandColor }}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-sm shadow-md hover:opacity-90 active:scale-[0.98] transition flex items-center justify-between px-5"
              >
                <span className="flex items-center gap-2">
                  <span>🛒</span>
                  Add to Cart
                </span>
                <span>₱{selectedProduct.price * selectedQuantity}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. CART & MESSENGER CHECKOUT DRAWER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-lg text-stone-900">
                  Your Order
                </h2>
                <p className="text-xs text-stone-500">
                  Direct order to {store.name}
                </p>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {/* Cart Items List */}
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="bg-stone-50 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-stone-900">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          ₱{item.product.price} × {item.quantity} ={" "}
                          <span className="font-semibold text-stone-800">
                            ₱{item.product.price * item.quantity}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="w-7 h-7 rounded-lg bg-white border border-stone-200 font-bold text-sm"
                        >
                          −
                        </button>
                        <span className="text-xs font-bold w-4 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="w-7 h-7 rounded-lg bg-white border border-stone-200 font-bold text-sm"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={item.note ?? ""}
                      onChange={(e) =>
                        updateItemNote(item.product.id, e.target.value)
                      }
                      placeholder="Add item note (e.g., Less sugar, extra pearls)..."
                      className="w-full text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              {/* Customer & Delivery Details */}
              <div className="space-y-3 pt-2 border-t border-stone-100">
                <h3 className="font-bold text-sm text-stone-800">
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

                {/* Delivery Method Selector */}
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
                            ? { backgroundColor: brandColor, color: "#fff" }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase border transition ${
                          deliveryMethod === method
                            ? "border-transparent"
                            : "bg-white border-stone-200 text-stone-700"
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

                {/* Payment Method Selector */}
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Payment Method
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {store.payments.map((pay, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPaymentMethod(pay.method)}
                        style={
                          paymentMethod === pay.method
                            ? { backgroundColor: brandColor, color: "#fff" }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase border transition ${
                          paymentMethod === pay.method
                            ? "border-transparent"
                            : "bg-white border-stone-200 text-stone-700"
                        }`}
                      >
                        {pay.method}
                      </button>
                    ))}
                  </div>

                  {/* Show Account Details for Selected Payment (e.g., GCash number) */}
                  {(() => {
                    const selectedPay = store.payments.find(
                      (p) => p.method === paymentMethod
                    )
                    if (
                      !selectedPay ||
                      (!selectedPay.accountNumber && !selectedPay.instructions)
                    )
                      return null
                    return (
                      <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900">
                        {selectedPay.accountName && (
                          <p className="font-semibold">
                            {selectedPay.accountName}
                          </p>
                        )}
                        {selectedPay.accountNumber && (
                          <p className="font-mono">{selectedPay.accountNumber}</p>
                        )}
                        {selectedPay.instructions && (
                          <p className="text-amber-700 mt-0.5">
                            {selectedPay.instructions}
                          </p>
                        )}
                      </div>
                    )
                  })()}
                </div>

                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Optional note to seller..."
                  className="w-full text-sm border border-stone-200 rounded-xl px-3 py-2 focus:outline-none"
                />
              </div>
            </div>

            {/* Footer Totals & Messenger CTA */}
            <div className="p-5 border-t border-stone-100 bg-stone-50 space-y-3">
              <div className="space-y-1 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₱{subtotal}</span>
                </div>
                {deliveryMethod !== "pickup" && (
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    <span>{deliveryFee > 0 ? `₱${deliveryFee}` : "TBD"}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-stone-900 pt-1">
                  <span>Total</span>
                  <span>₱{grandTotal}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSendError("")
                  setIsOrderSummaryOpen(true)
                }}
                disabled={cart.length === 0}
                style={{ backgroundColor: brandColor }}
                className="w-full py-3.5 px-5 rounded-2xl text-white font-bold text-sm shadow-md hover:brightness-110 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-between gap-3"
              >
                <span className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-lg">🧾</span>
                  <span className="text-left">
                    <span className="block">Review Order</span>
                    <span className="block text-[10px] font-medium text-white/75">Check your details before sending</span>
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span>₱{grandTotal}</span>
                  <span aria-hidden="true">→</span>
                </span>
              </button>

              {sendError && (
                <p role="alert" className="text-center text-xs text-rose-600 font-medium">
                  {sendError}
                </p>
              )}

              {copiedOrder && (
                <p className="text-center text-[11px] text-emerald-700 font-medium">
                  ✓ Order summary copied. Paste it in Messenger if it doesn&apos;t auto-fill.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDER SUMMARY CONFIRMATION MODAL */}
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
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] font-bold text-stone-400">Almost there</p>
                <h2 id="order-summary-title" className="text-xl font-extrabold text-stone-900">Order Summary</h2>
                <p className="text-xs text-stone-500">Please review your order before sending.</p>
              </div>
              <button
                type="button"
                aria-label="Close order summary"
                onClick={() => setIsOrderSummaryOpen(false)}
                className="w-9 h-9 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-stone-800">Items ({totalItems})</h3>
                  <button
                    type="button"
                    onClick={() => setIsOrderSummaryOpen(false)}
                    className="text-xs font-semibold underline underline-offset-2"
                    style={{ color: brandColor }}
                  >
                    Edit order
                  </button>
                </div>
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-start gap-3 py-2 border-b border-stone-100 last:border-0">
                    <div className="w-12 h-12 rounded-xl bg-stone-100 overflow-hidden shrink-0">
                      {item.product.image ? (
                        <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">🛍️</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-stone-900">{item.product.name}</p>
                      <p className="text-xs text-stone-500">₱{item.product.price} × {item.quantity}</p>
                      {item.note && <p className="text-xs text-stone-500 italic mt-0.5">Note: {item.note}</p>}
                    </div>
                    <p className="font-bold text-sm text-stone-900">₱{item.product.price * item.quantity}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-stone-50 p-4 space-y-2">
                <h3 className="font-bold text-sm text-stone-800 mb-2">Customer & Fulfillment</h3>
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-stone-500">Name</span>
                  <span className="font-semibold text-stone-900 text-right">{customerName || "Not provided"}</span>
                </div>
                {customerPhone && (
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-stone-500">Mobile</span>
                    <span className="font-semibold text-stone-900 text-right">{customerPhone}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-stone-500">Method</span>
                  <span className="font-semibold text-stone-900 capitalize">{deliveryMethod}</span>
                </div>
                {deliveryMethod !== "pickup" && deliveryAddress && (
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-stone-500">Address</span>
                    <span className="font-semibold text-stone-900 text-right max-w-[65%]">{deliveryAddress}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-stone-500">Payment</span>
                  <span className="font-semibold text-stone-900 uppercase">{paymentMethod}</span>
                </div>
                {orderNote && (
                  <div className="pt-2 border-t border-stone-200">
                    <p className="text-xs text-stone-500">Order note</p>
                    <p className="text-sm text-stone-800">{orderNote}</p>
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-stone-100 pt-4">
                <div className="flex justify-between text-sm text-stone-600">
                  <span>Subtotal</span><span>₱{subtotal}</span>
                </div>
                {deliveryMethod !== "pickup" && (
                  <div className="flex justify-between text-sm text-stone-600">
                    <span>Delivery fee</span><span>{deliveryFee > 0 ? `₱${deliveryFee}` : "To be confirmed"}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-lg font-extrabold text-stone-900 pt-2 border-t border-dashed border-stone-200">
                  <span>Total</span><span>₱{grandTotal}{deliveryMethod !== "pickup" && deliveryFee === 0 ? " + delivery fee" : ""}</span>
                </div>
              </div>

              {(!customerName.trim() || (deliveryMethod !== "pickup" && !deliveryAddress.trim())) && (
                <div role="alert" className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                  {!customerName.trim() && <p>• Please enter your name in the checkout form.</p>}
                  {deliveryMethod !== "pickup" && !deliveryAddress.trim() && <p>• Please enter your complete delivery address in the checkout form.</p>}
                  <p className="mt-1">Close this summary and complete the required details before sending.</p>
                </div>
              )}
              {sendError && <p role="alert" className="text-xs text-rose-600">{sendError}</p>}
            </div>

            <div className="p-5 border-t border-stone-100 bg-stone-50 space-y-3">
              <button
                type="button"
                onClick={handleSendOrder}
                disabled={!customerName.trim() || cart.length === 0 || (deliveryMethod !== "pickup" && !deliveryAddress.trim())}
                style={{ backgroundColor: brandColor }}
                className="w-full py-3.5 px-5 rounded-2xl text-white font-bold text-sm shadow-md hover:brightness-110 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center justify-center gap-3"
              >
                <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center text-lg">💬</span>
                <span>Confirm & Send via Messenger</span>
                <span aria-hidden="true">→</span>
              </button>
              <p className="text-center text-[10px] text-stone-400">Your order details will be prepared in a Messenger conversation with this store.</p>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default StorePage

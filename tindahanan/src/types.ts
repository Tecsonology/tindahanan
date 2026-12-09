// ============================================
// TINDAHANAN — Types
// Tinda + Tahanan
// ============================================

// ---------- ID ----------
export type ID = string // use nanoid() or crypto.randomUUID()

// ---------- PRODUCT ----------

export type ProductCategory = string
// Example: "Milk Tea" | "Snacks" | "Ham" | "Cakes"
// Gawin mong string para kahit anong category ni seller, pwede.
// Kung gusto mo strict, gawin mong union: type Category = "Milk Tea" | "Snacks"

export type ProductStatus = "available" | "soldout" | "hidden"

export interface Product {
  id: ID
  name: string // "Classic Milk Tea"
  description?: string // "With pearls, less sugar option"
  price: number // 99 — in PHP, no decimals, integer lang
  originalPrice?: number // 129 — pag may sale, para may strikethrough
  category: ProductCategory // "Milk Tea"
  image?: string // "/shops/tealuxe/classic.jpg" or Cloudinary URL
  status: ProductStatus // available = pwede order, soldout = grey out, hidden = di makita
  isBestSeller?: boolean // true = may "BEST SELLER" badge
  isPromo?: boolean // true = kasama sa Buy 1 Take 1
  stock?: number | null // null = unlimited, 0 = sold out. Optional lang for now.
  sortOrder?: number // 0,1,2 — pang-order ng display. Mababa = una.
  tags?: string[] // ["spicy", "bestseller", "new"] — pang-filter later
}

// For creating new product — walang id pa, si system magge-generate
export type NewProduct = Omit<Product, "id">

// For cart — product + quantity
export interface CartItem {
  product: Product
  quantity: number
  note?: string // "Less sugar", "Extra pearls"
}

// ---------- CATEGORY ----------
// Optional — pwede mo rin i-derive lang from products,
// pero mas okay may explicit Category para may icon / color / order

export interface Category {
  id: ID
  name: string // "Milk Tea"
  slug: string // "milk-tea" — pang-URL, pang-filter
  icon?: string // "🧋" or image URL
  description?: string
  sortOrder?: number
  isActive?: boolean
}

// ---------- STORE / SHOP ----------

export type DeliveryMethod = "pickup" | "grab" | "lalamove" | "rider" | "both"

export type OrderChannel = "messenger" | "whatsapp" | "sms" | "phone"

export interface StoreContact {
  channel: OrderChannel
  // Messenger: "https://m.me/tealuxe.pasay"
  // WhatsApp: "https://wa.me/639171234567"
  // Phone: "tel:09171234567"
  url: string
  label?: string // "Chat sa Messenger"
  isPrimary?: boolean // true = dito pupunta pag click ORDER
}

export interface StorePayment {
  method: "gcash" | "maya" | "bank" | "cod" | "cash"
  accountName?: string // "Juan Dela Cruz"
  accountNumber?: string // "0917-123-4567"
  qrImage?: string // "/shops/tealuxe/gcash-qr.jpg"
  instructions?: string // "Send screenshot after payment"
}

export interface StoreHours {
  open: string // "10:00" — 24h format
  close: string // "22:00"
  days?: string[] // ["Mon", "Tue", "Wed"...] — kung walang days, everyday
  isOpenNow?: boolean // computed sa frontend
}

export interface StorePromo {
  id: ID
  title: string // "Christmas Promo - Buy 1 Take 1"
  description: string // "Dec 10-25 only. Screenshot to claim."
  image?: string
  startDate?: string // "2026-12-10"
  endDate?: string // "2026-12-25"
  isActive: boolean
  code?: string // "PASKO20" — optional
}

export type StoreStatus = "active" | "paused" | "closed"

export interface Store {
  id: ID
  slug: string // "tealuxe" — ito yung nasa URL: tindahanan.ph/tealuxe
  name: string // "TeaLuxe Milk Tea House"
  tagline?: string // "Best milk tea in Pasay"
  description?: string
  logo?: string // "/shops/tealuxe/logo.jpg"
  coverImage?: string // "/shops/tealuxe/cover.jpg"
  color: string // "#0d4d2e" — brand color, pang-buttons
  secondaryColor?: string // "#ffc300"

  // Contact & Orders
  contacts: StoreContact[] // at least 1, primary = Messenger
  // Shortcut para hindi ka na maghanap sa contacts array
  messengerUrl?: string // "https://m.me/tealuxe.pasay"

  // Location
  address?: string // "123 Taft Ave, Pasay"
  barangay?: string
  city?: string // "Pasay"
  googleMapsUrl?: string

  // Hours
  hours?: StoreHours
  status: StoreStatus

  // Payment
  payments: StorePayment[] // GCash, COD, etc.

  // Products & Categories
  products: Product[]
  categories: Category[] // derive from products kung wala

  // Promo
  promos?: StorePromo[]

  // Delivery
  deliveryMethods: DeliveryMethod[] // ["pickup", "grab"]
  deliveryFee?: number // 50 — flat fee kung may sarili silang rider
  deliveryNote?: string // "Free delivery within Pasay for orders 500+"

  // Meta — for you, yung may-ari ng Tindahanan
  ownerName?: string // "Ate Nena"
  ownerPhone?: string
  ownerEmail?: string
  plan: "starter" | "pro" // starter = ₱299, pro = ₱499/month
  createdAt: string // ISO date
  updatedAt: string
  isFeatured?: boolean // true = lalabas sa homepage ng Tindahanan
}

// For creating new store — seller nag-fill up ng form, wala pa id / dates
export type NewStore = Omit<Store, "id" | "createdAt" | "updatedAt" | "products" | "categories"> & {
  products?: Product[]
  categories?: Category[]
}

// ---------- ORDER ----------

export type OrderStatus = 
  | "pending" // bagong submit, hindi pa nare-replyan ni seller
  | "confirmed" // ni-confirm ni seller
  | "preparing" // ginagawa na
  | "ready" // ready for pickup / rider
  | "delivering" // nasa rider na
  | "completed" // nakuha na
  | "cancelled"

export type PaymentStatus = "unpaid" | "paid" | "pending-proof"

export interface OrderItem {
  productId: ID
  productName: string // snapshot — kahit magbago price later, ito pa rin yung binili
  productPrice: number
  quantity: number
  note?: string
  subtotal: number // price * quantity
}

export interface OrderCustomer {
  name: string
  phone?: string
  address?: string
  note?: string // "Gate 2, color green house"
}

export interface OrderDelivery {
  method: DeliveryMethod
  fee: number
  address?: string
  riderName?: string
  trackingUrl?: string // Lalamove / Grab tracking link
  estimatedTime?: string // "30-45 mins"
}

export interface Order {
  id: ID
  storeId: ID
  storeSlug: string
  storeName: string
  items: OrderItem[]
  subtotal: number
  deliveryFee: number
  total: number
  customer: OrderCustomer
  delivery: OrderDelivery
  paymentMethod: StorePayment["method"]
  paymentStatus: PaymentStatus
  paymentProofImage?: string // GCash screenshot
  status: OrderStatus
  createdAt: string
  // Pang-Messenger: yung formatted message na sinend
  messengerMessage?: string
}

// Para sa cart checkout form
export type NewOrder = Omit<Order, "id" | "createdAt" | "status" | "paymentStatus"> & {
  status?: OrderStatus
  paymentStatus?: PaymentStatus
}

// ---------- TINDAHANAN APP STATE ----------

export interface TindahananState {
  stores: Store[]
  currentStore?: Store
  cart: CartItem[]
  activeCategory: string // "All" or category slug
}
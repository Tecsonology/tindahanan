
// ============================================
// MINEYU — Types
// Multi-industry, multi-store ordering and
// management platform
// ============================================

// ---------- ID ----------

export type ID = string;

// ---------- STORE INDUSTRY ----------

export type StoreIndustry =
  | "food_beverage"
  | "fashion_apparel"
  | "beauty_personal_care"
  | "health_wellness"
  | "electronics_gadgets"
  | "home_living"
  | "grocery_convenience"
  | "retail_general"
  | "arts_crafts_gifts"
  | "services"
  | "other";

export interface IndustryOption {
  value: StoreIndustry;
  label: string;
  description: string;
}

export const STORE_INDUSTRIES: IndustryOption[] = [
  {
    value: "food_beverage",
    label: "Food & Beverages",
    description: "Restaurants, cafés, milk tea, bakeries, and food shops.",
  },
  {
    value: "fashion_apparel",
    label: "Fashion & Apparel",
    description: "Clothing, shoes, bags, and fashion accessories.",
  },
  {
    value: "beauty_personal_care",
    label: "Beauty & Personal Care",
    description: "Skincare, cosmetics, beauty products, and salons.",
  },
  {
    value: "health_wellness",
    label: "Health & Wellness",
    description: "Fitness, wellness, and health-related products.",
  },
  {
    value: "electronics_gadgets",
    label: "Electronics & Gadgets",
    description: "Phones, computers, gadgets, and accessories.",
  },
  {
    value: "home_living",
    label: "Home & Living",
    description: "Furniture, appliances, and home decorations.",
  },
  {
    value: "grocery_convenience",
    label: "Grocery & Convenience",
    description: "Groceries, mini marts, and convenience stores.",
  },
  {
    value: "retail_general",
    label: "Retail & General Merchandise",
    description: "Resellers, variety stores, and general merchandise.",
  },
  {
    value: "arts_crafts_gifts",
    label: "Arts, Crafts & Gifts",
    description: "Handmade products, customized items, and gifts.",
  },
  {
    value: "services",
    label: "Services",
    description: "Repair, cleaning, appointments, and other services.",
  },
  {
    value: "other",
    label: "Other",
    description: "Other businesses not listed above.",
  },
];

// Get readable industry name
export const getIndustryLabel = (
  industry: StoreIndustry
): string => {
  return (
    STORE_INDUSTRIES.find((item) => item.value === industry)?.label ??
    "Other"
  );
};

// ---------- PRODUCT ----------

export type ProductCategory = string;

export type ProductStatus = "available" | "soldout" | "hidden";

export interface Sizes {
  sizeName: string;
  price: number;
  stock?: number | null;
  isAvailable?: boolean;
}

export interface Product {
  id: ID;
  name: string;
  description?: string;
  price: number;
  size?: Sizes[];
  originalPrice?: number;
  category: ProductCategory;
  image?: string;
  status: ProductStatus;
  isBestSeller?: boolean;
  isPromo?: boolean;
  stock?: number | null;
  sortOrder?: number;
  tags?: string[];
}

// For creating new product — system generates the ID
export type NewProduct = Omit<Product, "id">;

// ---------- CART ----------

export interface CartItem {
  product: Product;
  quantity: number;
  note?: string;

  // Selected size and corresponding price
  size?: Sizes;
}

// Unique cart item identity (product + size)
export const getCartItemId = (item: CartItem): string => {
  return `${item.product.id}-${item.size?.sizeName ?? "default"}`;
};

// Get the selected size price or default product price
export const getCartItemPrice = (item: CartItem): number => {
  return item.size?.price ?? item.product.price;
};

// Calculate individual cart item subtotal
export const getCartItemSubtotal = (item: CartItem): number => {
  return getCartItemPrice(item) * item.quantity;
};

// Calculate entire cart subtotal
export const getCartSubtotal = (items: CartItem[]): number => {
  return items.reduce(
    (total, item) => total + getCartItemSubtotal(item),
    0
  );
};

// ---------- CATEGORY ----------

export interface Category {
  id: ID;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
}

// ---------- STORE / SHOP ----------

export type DeliveryMethod =
  | "pickup"
  | "grab"
  | "lalamove"
  | "rider"
  | "delivery";

export type OrderChannel =
  | "messenger"
  | "whatsapp"
  | "sms"
  | "phone";

export interface StoreContact {
  channel: OrderChannel;
  url: string;
  label?: string;
  isPrimary?: boolean;
}

export interface StorePayment {
  method: "gcash" | "maya" | "bank" | "cod" | "cash";
  accountName?: string;
  accountNumber?: string;
  qrImage?: string;
  instructions?: string;
}

export interface StoreHours {
  open: string;
  close: string;
  days?: string[];
  isOpenNow?: boolean;
}

export interface StorePromo {
  id: ID;
  title: string;
  description: string;
  image?: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  code?: string;
}

export interface ProductVariant {
  id: ID;
  name: string;
  options: string[];
}

export interface ProductOptionSelection {
  variantId: ID;
  variantName: string;
  option: string;
}

export type StoreStatus =
  | "active"
  | "paused"
  | "closed"
  | "suspended";

export type StorePlan = "free" | "starter" | "pro";

export type StorefrontTemplate =
  | "bistro"
  | "boutique"
  | "beauty"
  | "tech"
  | "market"
  | "living";


export interface Store {
  id: ID;
  slug: string;
  name: string;

  // Industry identification
  industry?: StoreIndustry;
  storefrontTemplate?: StorefrontTemplate;

  tagline?: string;
  description?: string;
  logo?: string;
  coverImage?: string;
  color: string;
  secondaryColor?: string;

  // Contact & Orders
  contacts: StoreContact[];
  messengerUrl?: string;

  // Location
  address?: string;
  barangay?: string;
  city?: string;
  googleMapsUrl?: string;

  // Hours
  hours?: StoreHours;
  status: StoreStatus;

  // Payment
  payments: StorePayment[];

  // Products & Categories
  products: Product[];
  categories: Category[];

  // Promo
  promos?: StorePromo[];

  // Delivery
  deliveryMethods: DeliveryMethod[];
  deliveryFee?: number;
  deliveryNote?: string;

  // Store owner / subscription
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  plan: StorePlan;

  createdAt: string;
  updatedAt: string;
  isFeatured?: boolean;
}

// For creating a new store
export type NewStore = Omit<
  Store,
  "id" | "createdAt" | "updatedAt" | "products" | "categories"
> & {
  products?: Product[];
  categories?: Category[];
};

// ---------- ORDER ----------

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "delivering"
  | "completed"
  | "cancelled";

export type PaymentStatus =
  | "unpaid"
  | "paid"
  | "pending-proof";

export interface OrderItem {
  productId: ID;
  productName: string;
  productPrice: number;

  // Selected product size snapshot
  sizeName?: string;

  quantity: number;
  note?: string;
  subtotal: number;
}

export interface OrderCustomer {
  name: string;
  phone?: string;
  address?: string;
  note?: string;
}

export interface OrderDelivery {
  method: DeliveryMethod;
  fee: number;
  address?: string;
  riderName?: string;
  trackingUrl?: string;
  estimatedTime?: string;
}

export interface Order {
  id: ID;
  storeId: ID;
  storeSlug: string;
  storeName: string;

  items: OrderItem[];

  subtotal: number;
  deliveryFee: number;
  total: number;

  customer: OrderCustomer;
  delivery: OrderDelivery;

  paymentMethod: StorePayment["method"];
  paymentStatus: PaymentStatus;
  paymentProofImage?: string;

  status: OrderStatus;
  createdAt: string;

  // Formatted message for Messenger
  messengerMessage?: string;
}

// For checkout form
export type NewOrder = Omit<
  Order,
  "id" | "createdAt" | "status" | "paymentStatus"
> & {
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
};

// ---------- ORDER TOTALS ----------

export interface CartTotals {
  subtotal: number;
  deliveryFee: number;
  total: number;
}

// ---------- MINEYU APP STATE ----------

export interface TindahananState {
  stores: Store[];
  currentStore?: Store;
  cart: CartItem[];
  activeCategory: string;
}


import { supabase } from "../lib/supabase";

import type {
  Store,
  Product,
  Category,
  Sizes,
  StoreContact,
  StorePayment,
  DeliveryMethod,
  StoreStatus,
  StoreIndustry,
  StorePlan,
  StorefrontTemplate
} from "../types";

// ============================================
// DATABASE TYPES
// ============================================

type DatabaseStore = {
  id: string;
  slug: string;
  name: string;
  industry: StoreIndustry | null;
  storefront_template: StorefrontTemplate | null;
  tagline: string | null;
  description: string | null;
  logo: string | null;
  cover_image: string | null;
  brand_color: string | null;
  secondary_color: string | null;
  contacts: StoreContact[] | null;
  messenger_url: string | null;
  address: string | null;
  barangay: string | null;
  city: string | null;
  google_maps_url: string | null;
  hours: Store["hours"] | null;
  status: string;
  payments: StorePayment[] | null;
  payment_methods: string[] | null;
  delivery_methods: DeliveryMethod[] | null;
  delivery_fee: number | null;
  delivery_note: string | null;
  plan: StorePlan;
  created_at: string;
  updated_at: string;
  is_featured: boolean | null;
};

type DatabaseCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number | null;
  is_active: boolean | null;
};

type DatabaseProduct = {
  id: string;
  store_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  images: string[] | null;
  price: number;
  compare_at_price: number | null;
  status: string;
  stock: number | null;
  track_inventory: boolean | null;
  is_featured: boolean | null;
  sort_order: number | null;
};

type DatabaseSize = {
  id: string;
  product_id: string;
  size_name: string;
  price: number;
  stock: number | null;
  sort_order: number | null;
  is_available: boolean | null;
};

// ============================================
// STATUS MAPPERS
// ============================================

const mapStoreStatus = (status: string): StoreStatus => {
  switch (status.toLowerCase()) {
    case "active":
      return "active";

    case "paused":
    case "inactive":
      return "paused";

    case "closed":
    case "suspended":
      return "closed";

    default:
      return "closed";
  }
};

const mapProductStatus = (status: string): Product["status"] => {
  switch (status.toLowerCase()) {
    case "soldout":
    case "sold_out":
    case "out_of_stock":
      return "soldout";

    case "hidden":
    case "inactive":
    case "draft":
      return "hidden";

    default:
      return "available";
  }
};

// ============================================
// GET STORE BY SLUG
// ============================================

export const getStoreBySlug = async (
  slug: string
): Promise<Store | undefined> => {
  // 1. GET STORE

  const { data: storeData, error: storeError } = await supabase
    .from("stores")
    .select(`
      id,
      slug,
      name,
      industry,
      storefront_template,
      tagline,
      description,
      logo,
      cover_image,
      brand_color,
      secondary_color,
      contacts,
      messenger_url,
      address,
      barangay,
      city,
      google_maps_url,
      hours,
      status,
      payments,
      payment_methods,
      delivery_methods,
      delivery_fee,
      delivery_note,
      plan,
      created_at,
      updated_at,
      is_featured
    `)
    .eq("slug", slug)
    .maybeSingle();

  if (storeError) {
    console.error("Store query error:", storeError);
    throw storeError;
  }

  if (!storeData) {
    return undefined;
  }

  const store = storeData as unknown as DatabaseStore;

  // 2. GET CATEGORIES AND PRODUCTS

  const [
    { data: categoryData, error: categoryError },
    { data: productData, error: productError },
  ] = await Promise.all([
    supabase
      .from("categories")
      .select(`
        id,
        name,
        slug,
        description,
        image_url,
        sort_order,
        is_active
      `)
      .eq("store_id", store.id)
      .order("sort_order", { ascending: true }),

    supabase
      .from("products")
      .select(`
        id,
        store_id,
        category_id,
        name,
        description,
        image_url,
        images,
        price,
        compare_at_price,
        status,
        stock,
        track_inventory,
        is_featured,
        sort_order
      `)
      .eq("store_id", store.id)
      .order("sort_order", { ascending: true }),
  ]);

  if (categoryError) {
    console.error("Category query error:", categoryError);
    throw categoryError;
  }

  if (productError) {
    console.error("Product query error:", productError);
    throw productError;
  }

  const categoriesRaw = (categoryData ?? []) as DatabaseCategory[];
  const productsRaw = (productData ?? []) as DatabaseProduct[];

  // 3. GET PRODUCT SIZES

  const productIds = productsRaw.map((product) => product.id);

  let sizesRaw: DatabaseSize[] = [];

  if (productIds.length > 0) {
    const { data: sizeData, error: sizeError } = await supabase
      .from("product_sizes")
      .select(`
        id,
        product_id,
        size_name,
        price,
        stock,
        sort_order,
        is_available
      `)
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });

    if (sizeError) {
      console.error("Product sizes query error:", sizeError);
      throw sizeError;
    }

    sizesRaw = (sizeData ?? []) as DatabaseSize[];
  }

  // 4. MAP CATEGORIES

  const categories: Category[] = categoriesRaw.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? undefined,
    image: category.image_url ?? undefined,
    sortOrder: category.sort_order ?? 0,
    isActive: category.is_active ?? true,
  }));

  // 5. MAP PRODUCTS AND THEIR SIZES

  const products: Product[] = productsRaw.map((product) => {
    const productSizes: Sizes[] = sizesRaw
      .filter(
        (size) =>
          size.product_id === product.id &&
          size.is_available !== false
      )
      .map((size) => ({
        sizeName: size.size_name,
        price: Number(size.price),
        stock: size.stock,
        isAvailable: size.is_available ?? true,
      }));

    const category = categoriesRaw.find(
      (item) => item.id === product.category_id
    );

    const images = product.images ?? [];

    return {
      id: product.id,
      name: product.name,
      description: product.description ?? undefined,
      price: Number(product.price),

      originalPrice:
        product.compare_at_price !== null
          ? Number(product.compare_at_price)
          : undefined,

      category: category?.name ?? "Uncategorized",

      image:
        product.image_url ??
        images[0] ??
        undefined,

      status: mapProductStatus(product.status),

      isBestSeller: product.is_featured ?? false,

      isPromo:
        product.compare_at_price !== null &&
        Number(product.compare_at_price) > Number(product.price),

      stock:
        product.track_inventory === false
          ? null
          : product.stock,

      size: productSizes,

      sortOrder: product.sort_order ?? 0,
    };
  });

  // 6. MAP PAYMENTS

  const savedPaymentDetails: StorePayment[] = Array.isArray(store.payments)
    ? store.payments
    : [];

  const enabledPaymentMethods: StorePayment["method"][] =
    Array.isArray(store.payment_methods)
      ? store.payment_methods.filter(
          (method): method is StorePayment["method"] =>
            ["gcash", "maya", "bank", "cod", "cash"].includes(method)
        )
      : savedPaymentDetails.map((payment) => payment.method);

  const payments: StorePayment[] = enabledPaymentMethods.map((method) => {
    const existingPayment = savedPaymentDetails.find(
      (payment) => payment.method === method
    );

    return existingPayment ?? { method };
  });

  // 7. RETURN STORE

  return {
    id: store.id,
    slug: store.slug,
    name: store.name,

    industry: store.industry ?? "other",
    storefrontTemplate: store.storefront_template ?? "bistro",

    tagline: store.tagline ?? undefined,
    description: store.description ?? undefined,

    logo: store.logo ?? undefined,
    coverImage: store.cover_image ?? undefined,

    color: store.brand_color ?? "#0d4d2e",
    secondaryColor: store.secondary_color ?? undefined,

    contacts: store.contacts ?? [],
    messengerUrl: store.messenger_url ?? undefined,

    address: store.address ?? undefined,
    barangay: store.barangay ?? undefined,
    city: store.city ?? undefined,
    googleMapsUrl: store.google_maps_url ?? undefined,

    hours: store.hours ?? undefined,
    status: mapStoreStatus(store.status),

    payments,
    products,
    categories,

    deliveryMethods: store.delivery_methods ?? [],
    deliveryFee: Number(store.delivery_fee ?? 0),
    deliveryNote: store.delivery_note ?? undefined,

    plan: store.plan as Store["plan"],

    createdAt: store.created_at,
    updatedAt: store.updated_at,

    isFeatured: store.is_featured ?? false,
  };
};

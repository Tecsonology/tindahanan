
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
} from "../types";

type DatabaseStore = {
  id: string;
  slug: string;
  name: string;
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
  owner_name: string | null;
  owner_phone: string | null;
  owner_email: string | null;
  plan: "starter" | "pro";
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

const mapStoreStatus = (status: string): StoreStatus => {
  if (status === "inactive") return "paused";
  if (status === "suspended") return "closed";
  return "active";
};

const mapProductStatus = (
  status: string
): Product["status"] => {
  if (status === "soldout") return "soldout";
  if (status === "hidden") return "hidden";
  return "available";
};

export const getStoreBySlug = async (
  slug: string
): Promise<Store | undefined> => {
  const { data: storeData, error: storeError } = await supabase
    .from("stores")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (storeError) throw storeError;
  if (!storeData) return undefined;

  const store = storeData as unknown as DatabaseStore;

  const [
    { data: categoryData, error: categoryError },
    { data: productData, error: productError },
  ] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("store_id", store.id)
      .order("sort_order", { ascending: true }),

    supabase
      .from("products")
      .select("*")
      .eq("store_id", store.id)
      .order("sort_order", { ascending: true }),
  ]);

  if (categoryError) throw categoryError;
  if (productError) throw productError;

  const categoriesRaw = (categoryData ?? []) as DatabaseCategory[];
  const productsRaw = (productData ?? []) as DatabaseProduct[];

  const productIds = productsRaw.map((product) => product.id);

  let sizesRaw: DatabaseSize[] = [];

  if (productIds.length > 0) {
    const { data: sizeData, error: sizeError } = await supabase
      .from("product_sizes")
      .select("*")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });

    if (sizeError) throw sizeError;

    sizesRaw = (sizeData ?? []) as DatabaseSize[];
  }

  const categories: Category[] = categoriesRaw.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? undefined,
    image: category.image_url ?? undefined,
    sortOrder: category.sort_order ?? 0,
    isActive: category.is_active ?? true,
  }));

  const products: Product[] = productsRaw.map((product) => {
    const productSizes: Sizes[] = sizesRaw
      .filter((size) => size.product_id === product.id)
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
      image: product.image_url ?? images[0] ?? undefined,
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

  const payments =
    store.payments ??
    (store.payment_methods ?? []).map((method) => ({
      method: method as StorePayment["method"],
    }));

  return {
    id: store.id,
    slug: store.slug,
    name: store.name,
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

    ownerName: store.owner_name ?? undefined,
    ownerPhone: store.owner_phone ?? undefined,
    ownerEmail: store.owner_email ?? undefined,

    plan: store.plan,
    createdAt: store.created_at,
    updatedAt: store.updated_at,
    isFeatured: store.is_featured ?? false,
  };
};

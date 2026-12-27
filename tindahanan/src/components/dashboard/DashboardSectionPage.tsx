
import { useLocation, Link } from "react-router";
import { useEffect, useState } from "react";

import {
  Store,
  Package,
  Tags,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  Settings,
  ArrowLeft,
  ExternalLink,
  Plus,
  RefreshCw,
  X,
  Bell,
  Pencil,
  Trash2,
  CreditCard,
  ShieldCheck,
  Clock3,
  AlertCircle,
} from "lucide-react";

import type { ElementType } from "react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";
import MyStoreSection from "../store/MyStoreSection";
import AnalyticsSection from "../analytics/AnalyticsSection";

// ============================================
// TYPES
// ============================================

interface Category {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

interface ProductSize {
  id: string;
  product_id: string;
  size_name: string;
  price: number;
  stock: number | null;
  is_available: boolean;
  sort_order: number;
}

interface Product {
  id: string;
  store_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  images: string[] | null;
  price: number;
  status: string;
  stock: number | null;
  is_featured: boolean;
  sort_order: number;
}

interface ProductWithDetails extends Product {
  categoryName: string;
  sizes: ProductSize[];
}

// ============================================
// ORDER TYPES
// ============================================

interface OrderRecord {
  id: string;
  store_id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  delivery_method: string | null;
  delivery_address: string | null;
  payment_method: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  notes: string | null;
  status: string;
  payment_status: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  size_name: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  item_note: string | null;
}

interface StorePaymentAccount {
  id: string;
  store_id: string;
  provider: string;
  account_id: string | null;
  connection_status: "not_connected" | "pending" | "connected" | "disconnected" | "restricted";
  gcash_enabled: boolean;
  connected_at: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================
// DASHBOARD SECTIONS
// ============================================

const sections: Record<
  string,
  {
    title: string;
    description: string;
    icon: ElementType;
    features: string[];
  }
> = {
  store: {
    title: "My Store",
    description: "Manage your store profile and online storefront.",
    icon: Store,
    features: [
      "Store name and description",
      "Store logo and cover image",
      "Store URL and branding",
      "Delivery and payment settings",
    ],
  },

  products: {
    title: "Products",
    description: "Manage the products available in your online store.",
    icon: Package,
    features: [
      "Add new products",
      "Edit product information",
      "Manage prices and sizes",
      "Update product availability",
    ],
  },

  categories: {
    title: "Categories",
    description: "Organize your products into categories.",
    icon: Tags,
    features: [
      "Create categories",
      "Edit category details",
      "Upload category images",
      "Organize your catalog",
    ],
  },

  orders: {
    title: "Orders",
    description: "Monitor and manage customer orders.",
    icon: ShoppingCart,
    features: [
      "View incoming orders",
      "Update order statuses",
      "Review order details",
      "Track transactions",
    ],
  },

  customers: {
    title: "Customers",
    description: "Manage your store's customer information.",
    icon: Users,
    features: [
      "View customer records",
      "Review customer orders",
      "Track purchase history",
      "View customer details",
    ],
  },

  analytics: {
    title: "Analytics",
    description: "Understand your store's business performance.",
    icon: ChartNoAxesCombined,
    features: [
      "Revenue reports",
      "Sales performance",
      "Best-selling products",
      "Order statistics",
    ],
  },

  payments: {
    title: "Payment Settings",
    description: "Connect and manage payment processing for this store.",
    icon: CreditCard,
    features: [
      "Connect your store's PayMongo account",
      "Accept GCash payments online",
      "Receive payment confirmations automatically",
      "Manage your payment connection",
    ],
  },

  settings: {
    title: "Settings",
    description: "Configure your MineYu account and store.",
    icon: Settings,
    features: [
      "Account information",
      "Store preferences",
      "Team and member settings",
      "Subscription information",
    ],
  },
};

// ============================================
// HELPERS
// ============================================

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(price);

const getProductImage = (product: Product) =>
  product.image_url || product.images?.[0] || null;

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));

const getStatusStyle = (status: string) => {
  switch (status) {
    case "pending":
      return "bg-yellow-50 text-yellow-700";
    case "confirmed":
      return "bg-blue-50 text-blue-700";
    case "preparing":
      return "bg-orange-50 text-orange-700";
    case "ready":
      return "bg-purple-50 text-purple-700";
    case "delivering":
      return "bg-indigo-50 text-indigo-700";
    case "completed":
      return "bg-green-50 text-green-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

// ============================================
// ORDER STATUS WORKFLOW
// ============================================

const orderStatusTransitions: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["delivering", "completed", "cancelled"],
  delivering: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

// ============================================
// COMPONENT
// ============================================

function DashboardSectionPage() {
  const location = useLocation();

  const sectionKey = location.pathname.split("/").pop() || "";
  const section = sections[sectionKey];

  // ==========================================
  // SELECTED STORE
  // ==========================================

  const {
    selectedStore,
    loading: storeLoading,
  } = useDashboardStore();

  // ==========================================
  // PRODUCT / CATEGORY STATES
  // ==========================================

  const [products, setProducts] = useState<ProductWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [productToDelete, setProductToDelete] =
    useState<ProductWithDetails | null>(null);

  const [deletingProductId, setDeletingProductId] =
    useState<string | null>(null);

  const [deleteError, setDeleteError] = useState("");

  const [categoryToDelete, setCategoryToDelete] =
    useState<Category | null>(null);

  const [deletingCategoryId, setDeletingCategoryId] =
    useState<string | null>(null);

  const [deleteCategoryError, setDeleteCategoryError] = useState("");

  // ==========================================
  // ORDER STATES
  // ==========================================

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItemRecord[]>([]);

  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);

  // ==========================================
  // REALTIME NOTIFICATION STATE
  // ==========================================

  const [newOrderNotification, setNewOrderNotification] =
    useState<string | null>(null);

  // ==========================================
  // GENERAL STATES
  // ==========================================

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // PAYMENT SETTINGS STATE
  // ==========================================

  const [paymentAccount, setPaymentAccount] =
    useState<StorePaymentAccount | null>(null);
  const [paymentAccountLoading, setPaymentAccountLoading] =
    useState(false);
  const [paymentAccountError, setPaymentAccountError] =
    useState("");

  // ==========================================
  // FETCH DATA FOR SELECTED STORE
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchSectionData = async () => {
      if (storeLoading) return;

      if (!selectedStore) {
        setProducts([]);
        setCategories([]);
        setOrders([]);
        setOrderItems([]);
        setNewOrderNotification(null);
        setError("Please select a store first.");
        setLoading(false);
        return;
      }

      // Analytics loads its own data.
      if (!["products", "categories", "orders"].includes(sectionKey)) {
        setLoading(false);
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");

        setProducts([]);
        setCategories([]);
        setOrders([]);
        setOrderItems([]);

        const storeId = selectedStore.id;

        // =====================================
        // PRODUCTS
        // =====================================

        if (sectionKey === "products") {
          const {
            data: productData,
            error: productError,
          } = await supabase
            .from("products")
            .select("*")
            .eq("store_id", storeId)
            .order("sort_order", { ascending: true });

          if (productError) throw productError;

          const productIds = (productData || []).map(
            (product) => product.id
          );

          const [
            { data: categoryData, error: categoryError },
            sizeResult,
          ] = await Promise.all([
            supabase
              .from("categories")
              .select("*")
              .eq("store_id", storeId)
              .order("sort_order", { ascending: true }),

            productIds.length > 0
              ? supabase
                  .from("product_sizes")
                  .select("*")
                  .in("product_id", productIds)
                  .order("sort_order", { ascending: true })
              : Promise.resolve({
                  data: [] as ProductSize[],
                  error: null,
                }),
          ]);

          if (categoryError) throw categoryError;
          if (sizeResult.error) throw sizeResult.error;

          if (cancelled) return;

          const categoryList = (categoryData || []) as Category[];
          const sizeList = (sizeResult.data || []) as ProductSize[];

          const formattedProducts: ProductWithDetails[] = (
            (productData || []) as Product[]
          ).map((product) => {
            const category = categoryList.find(
              (item) => item.id === product.category_id
            );

            return {
              ...product,
              categoryName: category?.name || "Uncategorized",
              sizes: sizeList.filter(
                (size) => size.product_id === product.id
              ),
            };
          });

          setProducts(formattedProducts);
        }

        // =====================================
        // CATEGORIES
        // =====================================

        if (sectionKey === "categories") {
          const { data, error: categoryError } = await supabase
            .from("categories")
            .select("*")
            .eq("store_id", storeId)
            .order("sort_order", { ascending: true });

          if (categoryError) throw categoryError;

          if (cancelled) return;

          setCategories((data || []) as Category[]);
        }

        // =====================================
        // ORDERS
        // =====================================

        if (sectionKey === "orders") {
          const {
            data: orderData,
            error: orderError,
          } = await supabase
            .from("orders")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: false });

          if (orderError) throw orderError;

          const orderList: OrderRecord[] = (
            orderData || []
          ).map((order) => ({
            ...order,
            subtotal: Number(order.subtotal),
            delivery_fee: Number(order.delivery_fee),
            total: Number(order.total),
            is_read: Boolean(order.is_read),
          })) as OrderRecord[];

          const orderIds = orderList.map((order) => order.id);

          let itemList: OrderItemRecord[] = [];

          if (orderIds.length > 0) {
            const {
              data: itemData,
              error: itemError,
            } = await supabase
              .from("order_items")
              .select("*")
              .in("order_id", orderIds)
              .order("created_at", { ascending: true });

            if (itemError) throw itemError;

            itemList = (itemData || []).map((item) => ({
              ...item,
              quantity: Number(item.quantity),
              unit_price: Number(item.unit_price),
              subtotal: Number(item.subtotal),
            })) as OrderItemRecord[];
          }

          if (cancelled) return;

          setOrders((currentOrders) => {
            const merged = new Map(
              currentOrders.map((order) => [order.id, order])
            );

            orderList.forEach((order) => {
              if (!merged.has(order.id)) {
                merged.set(order.id, order);
              }
            });

            return Array.from(merged.values()).sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );
          });

          setOrderItems((currentItems) => {
            const merged = new Map(
              currentItems.map((item) => [item.id, item])
            );

            itemList.forEach((item) => {
              if (!merged.has(item.id)) {
                merged.set(item.id, item);
              }
            });

            return Array.from(merged.values());
          });
        }
      } catch (err) {
        console.error("Failed to fetch section data:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load store data."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchSectionData();

    return () => {
      cancelled = true;
    };
  }, [sectionKey, selectedStore?.id, storeLoading]);

  // ==========================================
  // FETCH PAYMENT CONNECTION FOR SELECTED STORE
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchPaymentAccount = async () => {
      if (sectionKey !== "payments" || storeLoading || !selectedStore) {
        setPaymentAccount(null);
        setPaymentAccountError("");
        setPaymentAccountLoading(false);
        return;
      }

      setPaymentAccountLoading(true);
      setPaymentAccountError("");

      const { data, error: fetchError } = await supabase
  .from("store_payment_accounts")
  .select(
    "id, store_id, provider, account_id, connection_status, gcash_enabled, connected_at, created_at, updated_at"
  )
  .eq("store_id", selectedStore.id)
  .eq("provider", "paymongo")
  .maybeSingle();

      if (cancelled) return;

      if (fetchError) {
        console.error("Failed to load payment account:", fetchError);
        setPaymentAccountError(fetchError.message);
        setPaymentAccount(null);
      } else {
        setPaymentAccount((data as StorePaymentAccount | null) ?? null);
      }

      setPaymentAccountLoading(false);
    };

    void fetchPaymentAccount();

    return () => {
      cancelled = true;
    };
  }, [sectionKey, selectedStore?.id, storeLoading]);

  // ==========================================
  // REALTIME NEW ORDER SUBSCRIPTION
  // ==========================================

  useEffect(() => {
    if (
      storeLoading ||
      !selectedStore ||
      sectionKey !== "orders"
    ) {
      return;
    }

    const storeId = selectedStore.id;

    const channel = supabase
      .channel(`orders-${storeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `store_id=eq.${storeId}`,
        },
        (payload) => {
          const rawOrder = payload.new as Record<string, unknown>;

          const formattedOrder: OrderRecord = {
            id: String(rawOrder.id),
            store_id: String(rawOrder.store_id),
            order_number: Number(rawOrder.order_number),
            customer_name: String(rawOrder.customer_name ?? "Customer"),
            customer_phone: rawOrder.customer_phone
              ? String(rawOrder.customer_phone)
              : null,
            customer_email: rawOrder.customer_email
              ? String(rawOrder.customer_email)
              : null,
            delivery_method: rawOrder.delivery_method
              ? String(rawOrder.delivery_method)
              : null,
            delivery_address: rawOrder.delivery_address
              ? String(rawOrder.delivery_address)
              : null,
            payment_method: rawOrder.payment_method
              ? String(rawOrder.payment_method)
              : null,
            subtotal: Number(rawOrder.subtotal ?? 0),
            delivery_fee: Number(rawOrder.delivery_fee ?? 0),
            total: Number(rawOrder.total ?? 0),
            notes: rawOrder.notes ? String(rawOrder.notes) : null,
            status: String(rawOrder.status ?? "pending"),
            payment_status: String(rawOrder.payment_status ?? "unpaid"),
            is_read: false,
            created_at: String(
              rawOrder.created_at ?? new Date().toISOString()
            ),
            updated_at: String(
              rawOrder.updated_at ?? new Date().toISOString()
            ),
          };

          setOrders((currentOrders) => {
            const alreadyExists = currentOrders.some(
              (order) => order.id === formattedOrder.id
            );

            if (alreadyExists) return currentOrders;

            return [formattedOrder, ...currentOrders].sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );
          });

          setNewOrderNotification(
            `New order #${formattedOrder.order_number} from ${formattedOrder.customer_name}`
          );

          void (async () => {
            const {
              data,
              error: itemError,
            } = await supabase
              .from("order_items")
              .select("*")
              .eq("order_id", formattedOrder.id)
              .order("created_at", { ascending: true });

            if (itemError) {
              console.error(
                "Failed to fetch new order items:",
                itemError
              );
              return;
            }

            const newItems: OrderItemRecord[] = (
              data || []
            ).map((item) => ({
              ...item,
              quantity: Number(item.quantity),
              unit_price: Number(item.unit_price),
              subtotal: Number(item.subtotal),
            })) as OrderItemRecord[];

            setOrderItems((currentItems) => {
              const existingIds = new Set(
                currentItems.map((item) => item.id)
              );

              const uniqueNewItems = newItems.filter(
                (item) => !existingIds.has(item.id)
              );

              return [...currentItems, ...uniqueNewItems];
            });
          })();
        }
      )
      .subscribe((status) => {
        console.log("Orders realtime status:", status);

        if (status === "CHANNEL_ERROR") {
          console.error("Supabase Realtime subscription failed.");
        }

        if (status === "TIMED_OUT") {
          console.error("Supabase Realtime subscription timed out.");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [selectedStore?.id, sectionKey, storeLoading]);

  // ==========================================
  // ORDER FILTERING
  // ==========================================

  const filteredOrders = orders.filter((order) => {
    const search = orderSearch.trim().toLowerCase();

    const matchesSearch =
      !search ||
      String(order.order_number).includes(search) ||
      order.customer_name.toLowerCase().includes(search) ||
      (order.customer_phone || "").toLowerCase().includes(search);

    const matchesStatus =
      orderStatusFilter === "all" ||
      order.status === orderStatusFilter;

    return matchesSearch && matchesStatus;
  });

  // ==========================================
  // UPDATE ORDER
  // ==========================================

  const updateOrderField = async (
    orderId: string,
    field: "status" | "payment_status",
    value: string
  ) => {
    if (!selectedStore) return;

    const currentOrder = orders.find(
      (order) => order.id === orderId
    );

    if (!currentOrder) return;

    if (field === "status") {
      const allowedStatuses =
        orderStatusTransitions[currentOrder.status] || [];

      if (!allowedStatuses.includes(value)) {
        setError(
          `Cannot change order status from ${currentOrder.status} to ${value}.`
        );
        return;
      }

      if (
        value === "completed" &&
        currentOrder.delivery_method?.toLowerCase() !== "pickup" &&
        currentOrder.status !== "delivering"
      ) {
        setError(
          "Delivery orders must be marked as delivering first."
        );
        return;
      }
    }

    if (
      field === "payment_status" &&
      !["unpaid", "paid"].includes(value)
    ) {
      setError("Invalid payment status.");
      return;
    }

    try {
      setUpdatingOrder(orderId);
      setError("");

      const { error: updateError } = await supabase
        .from("orders")
        .update({ [field]: value })
        .eq("id", orderId)
        .eq("store_id", selectedStore.id);

      if (updateError) throw updateError;

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? { ...order, [field]: value }
            : order
        )
      );
    } catch (err) {
      console.error("Failed to update order:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update order."
      );
    } finally {
      setUpdatingOrder(null);
    }
  };

  // ==========================================
  // MARK ORDER AS READ
  // ==========================================

  const markOrderAsRead = async (orderId: string) => {
    if (!selectedStore) return;

    const order = orders.find(
      (item) => item.id === orderId
    );

    if (!order || order.is_read) return;

    setOrders((currentOrders) =>
      currentOrders.map((item) =>
        item.id === orderId
          ? { ...item, is_read: true }
          : item
      )
    );

    try {
      const { error: updateError } = await supabase
        .from("orders")
        .update({ is_read: true })
        .eq("id", orderId)
        .eq("store_id", selectedStore.id);

      if (updateError) throw updateError;
    } catch (err) {
      console.error("Failed to mark order as read:", err);

      setOrders((currentOrders) =>
        currentOrders.map((item) =>
          item.id === orderId
            ? { ...item, is_read: false }
            : item
        )
      );

      setError(
        err instanceof Error
          ? `Unable to mark order as read: ${err.message}`
          : "Unable to mark order as read."
      );
    }
  };

  // ==========================================
  // DELETE PRODUCT
  // ==========================================

  const handleDeleteProduct = async () => {
    if (!selectedStore || !productToDelete) return;

    const product = productToDelete;

    try {
      setDeletingProductId(product.id);
      setDeleteError("");

      const { data, error: deleteProductError } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id)
        .eq("store_id", selectedStore.id)
        .select("id");

      if (deleteProductError) throw deleteProductError;

      if (!data || data.length === 0) {
        throw new Error(
          "Product was not deleted. Check your permissions or whether the product still exists."
        );
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      setProductToDelete(null);
    } catch (err) {
      console.error("Failed to delete product:", err);

      setDeleteError(
        err instanceof Error
          ? err.message
          : "Unable to delete product."
      );
    } finally {
      setDeletingProductId(null);
    }
  };

  // ==========================================
  // DELETE CATEGORY
  // ==========================================

  const handleDeleteCategory = async () => {
    if (!selectedStore || !categoryToDelete) return;

    const category = categoryToDelete;

    try {
      setDeletingCategoryId(category.id);
      setDeleteCategoryError("");

      const { count, error: countError } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("store_id", selectedStore.id)
        .eq("category_id", category.id);

      if (countError) throw countError;

      if ((count ?? 0) > 0) {
        throw new Error(
          `This category has ${count} product(s) assigned to it. Move or remove those products from this category before deleting it.`
        );
      }

      const { data, error: deleteError } = await supabase
        .from("categories")
        .delete()
        .eq("id", category.id)
        .eq("store_id", selectedStore.id)
        .select("id");

      if (deleteError) throw deleteError;

      if (!data || data.length === 0) {
        throw new Error(
          "Category was not deleted. Check your permissions or whether the category still exists."
        );
      }

      setCategories((current) =>
        current.filter((item) => item.id !== category.id)
      );

      setCategoryToDelete(null);
    } catch (err) {
      console.error("Failed to delete category:", err);

      setDeleteCategoryError(
        err instanceof Error
          ? err.message
          : "Unable to delete category."
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  // ==========================================
  // INVALID SECTION
  // ==========================================

  if (!section) {
    return <div>Section not found.</div>;
  }

  const Icon = section.icon;

  // ==========================================
  // LOADING STATE
  // ==========================================

  const renderLoading = () => (
    <div className="flex flex-col items-center justify-center py-20">
      <RefreshCw
        size={28}
        className="text-orange-500 animate-spin mb-3"
      />

      <p className="text-sm text-gray-500">
        Loading {section.title.toLowerCase()}...
      </p>
    </div>
  );

  // ==========================================
  // ERROR STATE
  // ==========================================

  const renderError = () => (
    <div className="text-center py-16">
      <p className="text-sm text-red-500 mb-4">{error}</p>

      <button
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-medium"
      >
        <RefreshCw size={15} />
        Reload
      </button>
    </div>
  );

  // ==========================================
  // PRODUCTS
  // ==========================================

  const renderProducts = () => {
    if (loading || storeLoading) return renderLoading();
    if (error) return renderError();

    if (products.length === 0) {
      return (
        <div className="text-center py-16">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-4">
            <Package size={26} />
          </div>

          <h3 className="font-semibold text-gray-800">
            No products yet
          </h3>

          <p className="text-sm text-gray-400 mt-2">
            Start adding products to {selectedStore?.name}.
          </p>
        </div>
      );
    }

    return (
      <>
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-gray-500">
            {products.length}{" "}
            {products.length === 1 ? "product" : "products"} in{" "}
            <span className="font-semibold text-gray-700">
              {selectedStore?.name}
            </span>
          </p>

          <span className="text-xs text-gray-400">
            Selected store
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {products.map((product) => {
            const image = getProductImage(product);

            const startingPrice =
              product.sizes.length > 0
                ? Math.min(
                    ...product.sizes.map((size) =>
                      Number(size.price)
                    )
                  )
                : Number(product.price);

            return (
              <div
                key={product.id}
                className="bg-white border border-gray-100 rounded-2xl overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="relative h-48 bg-gray-50">
                  {image ? (
                    <img
                      src={image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <Package size={42} />
                    </div>
                  )}

                  <span
                    className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold ${
                      product.status === "available"
                        ? "bg-green-100 text-green-700"
                        : product.status === "soldout"
                          ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {product.status === "soldout"
                      ? "Sold out"
                      : product.status === "available"
                        ? "Available"
                        : product.status}
                  </span>

                  {product.is_featured && (
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-semibold">
                      Featured
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-medium text-orange-500 mb-2">
                    {product.categoryName}
                  </p>

                  <h3 className="font-bold text-gray-900 text-base">
                    {product.name}
                  </h3>

                  <p className="text-sm text-gray-400 mt-2 line-clamp-2 min-h-10">
                    {product.description || "No description available."}
                  </p>

                  <p className="text-lg font-bold text-gray-900 mt-4">
                    {product.sizes.length > 0
                      ? `From ${formatPrice(startingPrice)}`
                      : formatPrice(Number(product.price))}
                  </p>

                  {product.sizes.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <p className="text-xs text-gray-400 font-medium mb-2">
                        AVAILABLE SIZES
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {product.sizes.map((size) => (
                          <span
                            key={size.id}
                            className={`px-2.5 py-1 rounded-lg text-xs ${
                              size.is_available
                                ? "bg-gray-100 text-gray-600"
                                : "bg-red-50 text-red-400 line-through"
                            }`}
                          >
                            {size.size_name} ·{" "}
                            {formatPrice(Number(size.price))}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 gap-2">
                    <Link
                      to={`/dashboard/products/${product.id}/edit?storeId=${encodeURIComponent(
                        selectedStore!.id
                      )}`}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-orange-200 text-orange-600 hover:bg-orange-50 text-sm font-semibold transition-colors"
                    >
                      <Pencil size={15} />
                      Edit
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setProductToDelete(product);
                      }}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-sm font-semibold transition-colors"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </>
    );
  };

  // ==========================================
  // CATEGORIES
  // ==========================================

  const renderCategories = () => {
    if (loading || storeLoading) return renderLoading();
    if (error) return renderError();

    if (categories.length === 0) {
      return (
        <div className="text-center py-16">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-4">
            <Tags size={26} />
          </div>

          <h3 className="font-semibold text-gray-800">
            No categories yet
          </h3>

          <p className="text-sm text-gray-400 mt-2">
            Create categories for {selectedStore?.name}.
          </p>
        </div>
      );
    }

    return (
      <>
        <p className="text-sm text-gray-500 mb-5">
          {categories.length} categories in{" "}
          <span className="font-semibold text-gray-700">
            {selectedStore?.name}
          </span>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {categories.map((category) => (
            <div
              key={category.id}
              className="bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                {category.image_url ? (
                  <img
                    src={category.image_url}
                    alt={category.name}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                    <Tags size={23} />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-800 truncate">
                    {category.name}
                  </h3>

                  <p className="text-xs text-gray-400 mt-1">
                    {category.is_active ? (
                      <span className="text-green-600 font-medium">
                        Active
                      </span>
                    ) : (
                      <span className="text-gray-400">
                        Inactive
                      </span>
                    )}
                  </p>

                  {category.description && (
                    <p className="text-xs text-gray-400 mt-1 line-clamp-1">
                      {category.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 grid grid-cols-2 gap-2">
                <Link
                  to={`/dashboard/categories/${category.id}/edit?storeId=${encodeURIComponent(
                    selectedStore!.id
                  )}`}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-orange-200 text-orange-600 hover:bg-orange-50 text-sm font-semibold transition-colors"
                >
                  <Pencil size={15} />
                  Edit
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setDeleteCategoryError("");
                    setCategoryToDelete(category);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-sm font-semibold transition-colors"
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  // ==========================================
  // ORDERS
  // ==========================================

  const renderOrders = () => {
    if (loading || storeLoading) return renderLoading();
    if (error) return renderError();

    const pendingCount = orders.filter(
      (order) => order.status === "pending"
    ).length;

    const unreadCount = orders.filter(
      (order) => !order.is_read
    ).length;

    const totalRevenue = orders
      .filter((order) => order.payment_status === "paid")
      .reduce((total, order) => total + order.total, 0);

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-orange-50 rounded-2xl p-5">
            <p className="text-sm text-orange-600">Total Orders</p>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {orders.length}
            </p>
          </div>

          <div className="bg-yellow-50 rounded-2xl p-5">
            <p className="text-sm text-yellow-700">Pending Orders</p>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {pendingCount}
            </p>
          </div>

          <div className="bg-blue-50 rounded-2xl p-5">
            <p className="text-sm text-blue-700">Unread Orders</p>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {unreadCount}
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Orders not yet reviewed
            </p>
          </div>

          <div className="bg-green-50 rounded-2xl p-5">
            <p className="text-sm text-green-700">Paid Revenue</p>
            <p className="text-2xl font-bold text-gray-900 mt-2">
              {formatPrice(totalRevenue)}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={orderSearch}
            onChange={(event) => setOrderSearch(event.target.value)}
            placeholder="Search order number, customer, or phone..."
            className="flex-1 min-w-0 px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
          />

          <select
            value={orderStatusFilter}
            onChange={(event) =>
              setOrderStatusFilter(event.target.value)
            }
            className="px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm bg-white"
          >
            <option value="all">All Orders</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready">Ready</option>
            <option value="delivering">Delivering</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-4">
              <ShoppingCart size={26} />
            </div>

            <h3 className="font-semibold text-gray-800">
              {orders.length === 0
                ? "No orders yet"
                : "No matching orders"}
            </h3>

            <p className="text-sm text-gray-400 mt-2">
              {orders.length === 0
                ? "Customer orders will appear here."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const items = orderItems.filter(
                (item) => item.order_id === order.id
              );

              const isExpanded = expandedOrder === order.id;
              const isUpdating = updatingOrder === order.id;

              return (
                <div
                  key={order.id}
                  className={`border rounded-2xl overflow-hidden transition-colors ${
                    !order.is_read
                      ? "border-blue-200 bg-blue-50/30"
                      : "border-gray-100 bg-white"
                  }`}
                >
                  <div className="p-5">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-gray-900">
                            Order #{order.order_number}
                          </h3>

                          {!order.is_read && (
                            <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold tracking-wide">
                              NEW
                            </span>
                          )}

                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>
                        </div>

                        <p className="text-sm font-medium text-gray-700 mt-2">
                          {order.customer_name}
                        </p>

                        <p className="text-xs text-gray-400 mt-1">
                          {order.customer_phone || "No phone number"}
                          {" · "}
                          {formatDate(order.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="sm:text-right">
                          <p className="text-xs text-gray-400">
                            Order Total
                          </p>

                          <p className="text-lg font-bold text-gray-900">
                            {formatPrice(order.total)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const willExpand = !isExpanded;

                            setExpandedOrder(
                              willExpand ? order.id : null
                            );

                            if (willExpand) {
                              void markOrderAsRead(order.id);
                            }
                          }}
                          className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50"
                        >
                          {isExpanded ? "Hide Details" : "View Details"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-gray-100 bg-gray-50 p-5 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                            Customer Details
                          </h4>

                          <p className="text-sm font-semibold text-gray-800">
                            {order.customer_name}
                          </p>

                          <p className="text-sm text-gray-500 mt-1">
                            {order.customer_phone || "No phone provided"}
                          </p>

                          {order.customer_email && (
                            <p className="text-sm text-gray-500 mt-1">
                              {order.customer_email}
                            </p>
                          )}
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                            Delivery Details
                          </h4>

                          <p className="text-sm text-gray-700 capitalize">
                            {order.delivery_method || "Not specified"}
                          </p>

                          <p className="text-sm text-gray-500 mt-1">
                            {order.delivery_address || "Pickup / No address"}
                          </p>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
                          Ordered Products
                        </h4>

                        {items.length === 0 ? (
                          <p className="text-sm text-gray-400">
                            No order items found.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {items.map((item) => (
                              <div
                                key={item.id}
                                className="flex justify-between gap-4 bg-white rounded-xl p-4"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-gray-800">
                                    {item.product_name}
                                  </p>

                                  {item.size_name && (
                                    <p className="text-xs text-gray-400 mt-1">
                                      Size: {item.size_name}
                                    </p>
                                  )}

                                  <p className="text-xs text-gray-400 mt-1">
                                    Qty: {item.quantity} ×{" "}
                                    {formatPrice(item.unit_price)}
                                  </p>

                                  {item.item_note && (
                                    <p className="text-xs text-orange-600 mt-2">
                                      Note: {item.item_note}
                                    </p>
                                  )}
                                </div>

                                <p className="text-sm font-bold text-gray-800 whitespace-nowrap">
                                  {formatPrice(item.subtotal)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="bg-white rounded-xl p-4 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Subtotal</span>
                          <span>{formatPrice(order.subtotal)}</span>
                        </div>

                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">
                            Delivery Fee
                          </span>
                          <span>{formatPrice(order.delivery_fee)}</span>
                        </div>

                        <div className="flex justify-between font-bold border-t border-gray-100 pt-3">
                          <span>Total</span>
                          <span>{formatPrice(order.total)}</span>
                        </div>

                        <p className="text-xs text-gray-500 pt-1">
                          Payment method:{" "}
                          <span className="font-semibold uppercase">
                            {order.payment_method || "Not specified"}
                          </span>
                        </p>

                        <p className="text-xs text-gray-500">
                          Payment status:{" "}
                          <span className="font-semibold capitalize">
                            {order.payment_status}
                          </span>
                        </p>

                        {order.notes && (
                          <p className="text-sm text-gray-500 pt-2">
                            Customer note: {order.notes}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-2">
                            ORDER STATUS
                          </label>

                          <select
                            value={order.status}
                            disabled={
                              isUpdating ||
                              (orderStatusTransitions[order.status] || []).length === 0
                            }
                            onChange={(event) =>
                              void updateOrderField(
                                order.id,
                                "status",
                                event.target.value
                              )
                            }
                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-orange-400 disabled:opacity-50"
                          >
                            <option value={order.status}>
                              {order.status.charAt(0).toUpperCase() +
                                order.status.slice(1)}{" "}
                              (Current)
                            </option>

                            {(orderStatusTransitions[order.status] || [])
                              .filter((status) => {
                                if (
                                  status === "delivering" &&
                                  order.delivery_method?.toLowerCase() === "pickup"
                                ) {
                                  return false;
                                }

                                return true;
                              })
                              .map((status) => (
                                <option key={status} value={status}>
                                  {status.charAt(0).toUpperCase() +
                                    status.slice(1)}
                                </option>
                              ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-2">
                            PAYMENT STATUS
                          </label>

                          <select
                            value={order.payment_status}
                            disabled={isUpdating}
                            onChange={(event) =>
                              void updateOrderField(
                                order.id,
                                "payment_status",
                                event.target.value
                              )
                            }
                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-orange-400 disabled:opacity-50"
                          >
                            <option value="unpaid">Unpaid</option>
                            <option value="paid">Paid</option>
                          </select>
                        </div>
                      </div>

                      {isUpdating && (
                        <p className="text-xs text-orange-500">
                          Updating order...
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // MAIN RENDER
  // ==========================================

  return (
    <div className="space-y-7">
      {/* HEADER */}

      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-orange-500 mb-5"
        >
          <ArrowLeft size={15} />
          Back to overview
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center">
              <Icon size={27} />
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                {section.title}
              </h1>

              <p className="text-sm text-gray-500 mt-1">
                {section.description}
              </p>

              {selectedStore && (
                <p className="text-xs text-orange-500 mt-1">
                  {selectedStore.name}
                </p>
              )}
            </div>
          </div>

          {/* VISIT STORE */}

          {sectionKey === "store" && selectedStore && (
            <Link
              to={`/t/${encodeURIComponent(selectedStore.slug)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <ExternalLink size={16} />
              Visit My Store
            </Link>
          )}

          {/* ADD PRODUCT */}

          {sectionKey === "products" && selectedStore && (
            <Link
              to={`/dashboard/products/new?storeId=${encodeURIComponent(
                selectedStore.id
              )}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <Plus size={17} />
              Add Product
            </Link>
          )}

          {/* ADD CATEGORY */}

          {sectionKey === "categories" && selectedStore && (
            <Link
              to={`/dashboard/categories/new?storeId=${encodeURIComponent(
                selectedStore.id
              )}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <Plus size={17} />
              Add Category
            </Link>
          )}
        </div>
      </div>

      {/* REALTIME NEW ORDER NOTIFICATION */}

      {sectionKey === "orders" && newOrderNotification && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 bg-green-50 border border-green-200 rounded-xl p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
              <Bell size={19} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-green-800">
                New order received!
              </p>

              <p className="text-xs text-green-700 mt-1 break-words">
                {newOrderNotification}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNewOrderNotification(null)}
            className="shrink-0 p-2 text-green-700 hover:bg-green-100 rounded-lg transition-colors"
            aria-label="Dismiss notification"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* NO SELECTED STORE */}

      {!storeLoading && !selectedStore ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
          <Store
            size={32}
            className="mx-auto text-orange-400 mb-3"
          />

          <h3 className="font-semibold text-gray-800">
            No store selected
          </h3>

          <p className="text-sm text-gray-400 mt-2">
            Create or join a store to manage its information.
          </p>
        </div>
      ) : (
        <>
          {/* MY STORE */}

          {sectionKey === "store" && selectedStore && (
            <MyStoreSection />
          )}

          {/* PRODUCTS */}

          {sectionKey === "products" && (
            <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-8">
              {renderProducts()}
            </div>
          )}

          {/* CATEGORIES */}

          {sectionKey === "categories" && (
            <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-8">
              {renderCategories()}
            </div>
          )}

          {/* ORDERS */}

          {sectionKey === "orders" && (
            <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-8">
              {renderOrders()}
            </div>
          )}

          {/* ANALYTICS */}

          {sectionKey === "analytics" && (
            <AnalyticsSection />
          )}

          {/* PAYMENT SETTINGS */}

          {sectionKey === "payments" && selectedStore && (
            <div className="space-y-5">
              {paymentAccountError && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">Unable to load payment settings</p>
                    <p className="mt-1">{paymentAccountError}</p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-gray-100 bg-white p-5 md:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                      <CreditCard size={27} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-gray-900">PayMongo</h2>
                      <p className="mt-1 text-sm text-gray-500">GCash payments for {selectedStore.name}</p>
                    </div>
                  </div>
                  <span
  className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
    paymentAccount?.connection_status === "connected"
      ? "bg-green-50 text-green-700"
      : paymentAccount?.connection_status === "pending"
        ? "bg-yellow-50 text-yellow-700"
        : paymentAccount?.connection_status === "restricted"
          ? "bg-red-50 text-red-700"
          : "bg-gray-100 text-gray-600"
  }`}
>
  <span
    className={`h-2 w-2 rounded-full ${
      paymentAccount?.connection_status === "connected"
        ? "bg-green-500"
        : paymentAccount?.connection_status === "pending"
          ? "bg-yellow-500"
          : paymentAccount?.connection_status === "restricted"
            ? "bg-red-500"
            : "bg-gray-400"
    }`}
  />

  {paymentAccount?.connection_status === "connected"
    ? "Connected"
    : paymentAccount?.connection_status === "pending"
      ? "Pending"
      : paymentAccount?.connection_status === "restricted"
        ? "Restricted"
        : paymentAccount?.connection_status === "disconnected"
          ? "Disconnected"
          : "Not connected"}
</span>
                </div>

                <div className="mt-7 rounded-xl border border-gray-200 p-4 md:p-5">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-gray-100 p-2 text-gray-600">
                      <ShieldCheck size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900">Connect your own PayMongo account</h3>
                      <p className="mt-1 text-sm leading-6 text-gray-500">Each store will use its own PayMongo account so payments are processed for that store, rather than being pooled into MineYu's account.</p>
                    </div>
                  </div>

                  {paymentAccountLoading ? (
                    <div className="mt-5 flex items-center gap-2 text-sm text-gray-500">
                      <RefreshCw size={15} className="animate-spin" />
                      Checking connection status...
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-4 text-sm">
                        <span className="text-gray-500">Connection status</span>
                        <span className="font-medium capitalize text-gray-800">{paymentAccount?.connection_status?.replaceAll("_", " ") || "Not connected"}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-gray-500">GCash</span>
                        <span className="font-medium text-gray-800">{paymentAccount?.gcash_enabled ? "Enabled" : "Not configured"}</span>
                      </div>
                      {paymentAccount?.account_id && (
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="text-gray-500">PayMongo account ID</span>
                          <span className="max-w-[60%] truncate font-mono text-xs text-gray-700">{paymentAccount.account_id}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <div className="flex items-start gap-3">
                      <Clock3 size={19} className="mt-0.5 shrink-0 text-amber-700" />
                      <div>
                        <p className="text-sm font-semibold text-amber-900">PayMongo linking is not available yet</p>
                        <p className="mt-1 text-sm leading-6 text-amber-800">MineYu is preparing its platform integration. Linked Accounts access requires an eligible registered business account and PayMongo approval. You can continue setting up your store while this is pending.</p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled
                    title="Available after MineYu receives PayMongo Linked Accounts approval"
                    className="mt-5 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-gray-200 px-5 py-3 text-sm font-semibold text-gray-500 sm:w-auto"
                  >
                    <CreditCard size={17} />
                    Connect PayMongo (Coming soon)
                  </button>
                </div>

                <p className="mt-5 text-xs leading-5 text-gray-400">For security, PayMongo secret keys and webhook signing secrets will never be requested or stored in this dashboard form.</p>
              </div>
            </div>
          )}

          {/* OTHER SECTIONS */}

          {!["store", "products", "categories", "orders", "analytics", "payments"].includes(sectionKey) && (
            <div className="bg-white border border-gray-100 rounded-2xl p-6 md:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-2 h-2 bg-orange-500 rounded-full" />

                <h2 className="font-bold text-gray-900">
                  Available features
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {section.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-3 p-4 rounded-xl bg-gray-50"
                  >
                    <div className="w-7 h-7 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center text-xs">
                      ✓
                    </div>

                    <p className="text-sm text-gray-700">
                      {feature}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-8 py-12 border border-dashed border-gray-200 rounded-xl text-center">
                <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-3">
                  <Icon size={22} />
                </div>

                <h3 className="font-semibold text-gray-800">
                  {section.title} management
                </h3>

                <p className="text-sm text-gray-400 mt-2 max-w-sm mx-auto">
                  Manage {section.title.toLowerCase()} for{" "}
                  {selectedStore?.name}. This section will use the
                  currently selected store.
                </p>
              </div>
            </div>
          )}
        </>
      )}

      {/* ======================================
          DELETE PRODUCT CONFIRMATION
      ====================================== */}

      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Trash2 size={23} />
              </div>

              <button
                type="button"
                disabled={!!deletingProductId}
                onClick={() => {
                  setProductToDelete(null);
                  setDeleteError("");
                }}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="text-lg font-bold text-gray-900">
              Delete Product?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-gray-800">
                {productToDelete.name}
              </span>
              ?
            </p>

            <p className="mt-2 text-xs text-red-500">
              This action cannot be undone.
            </p>

            {deleteError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                {deleteError}
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!!deletingProductId}
                onClick={() => {
                  setProductToDelete(null);
                  setDeleteError("");
                }}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={!!deletingProductId}
                onClick={() => void handleDeleteProduct()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingProductId === productToDelete.id ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Delete Product
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================
          DELETE CATEGORY CONFIRMATION
      ====================================== */}

      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Trash2 size={23} />
              </div>

              <button
                type="button"
                disabled={!!deletingCategoryId}
                onClick={() => {
                  setCategoryToDelete(null);
                  setDeleteCategoryError("");
                }}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </div>

            <h2 className="text-lg font-bold text-gray-900">
              Delete Category?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-gray-800">
                {categoryToDelete.name}
              </span>
              ?
            </p>

            <p className="mt-2 text-xs text-gray-500">
              Categories with assigned products cannot be deleted.
              This action cannot be undone.
            </p>

            {deleteCategoryError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                {deleteCategoryError}
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!!deletingCategoryId}
                onClick={() => {
                  setCategoryToDelete(null);
                  setDeleteCategoryError("");
                }}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={!!deletingCategoryId}
                onClick={() => void handleDeleteCategory()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingCategoryId === categoryToDelete.id ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Delete Category
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardSectionPage;

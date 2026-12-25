
import { useEffect, useMemo, useState } from "react";

import {
  ChartNoAxesCombined,
  ShoppingCart,
  Wallet,
  Package,
  TrendingUp,
  RefreshCw,
  Receipt,
  CreditCard,
  CalendarDays,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../dashboard/DashboardStoreContext";

// ============================================
// TYPES
// ============================================

type DateRange = "7" | "30" | "90" | "all";

interface AnalyticsOrder {
  id: string;
  store_id: string;
  order_number: number;
  total: number;
  status: string;
  payment_status: string;
  payment_method: string | null;
  created_at: string;
}

interface AnalyticsOrderItem {
  id: string;
  order_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface ChartPoint {
  key: string;
  label: string;
  revenue: number;
}

interface ProductPerformance {
  name: string;
  quantity: number;
  revenue: number;
}

// ============================================
// HELPERS
// ============================================

const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(value);

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-PH").format(value);

const getRangeStart = (range: DateRange): Date | null => {
  if (range === "all") return null;

  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - (Number(range) - 1));

  return date;
};

const getDateKey = (dateString: string, monthly: boolean) => {
  const date = new Date(dateString);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  if (monthly) {
    return `${year}-${month}`;
  }

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatChartLabel = (key: string, monthly: boolean) => {
  if (monthly) {
    const [year, month] = key.split("-").map(Number);

    return new Date(year, month - 1, 1).toLocaleDateString("en-PH", {
      month: "short",
      year: "2-digit",
    });
  }

  const [year, month, day] = key.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-400",
  confirmed: "bg-blue-500",
  preparing: "bg-orange-500",
  ready: "bg-purple-500",
  delivering: "bg-indigo-500",
  completed: "bg-green-500",
  cancelled: "bg-red-400",
};

const statusLabels: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  delivering: "Delivering",
  completed: "Completed",
  cancelled: "Cancelled",
};

// ============================================
// COMPONENT
// ============================================

export default function AnalyticsSection() {
  const { selectedStore, loading: storeLoading } =
    useDashboardStore();

  const [dateRange, setDateRange] = useState<DateRange>("30");

  const [orders, setOrders] = useState<AnalyticsOrder[]>([]);
  const [orderItems, setOrderItems] = useState<AnalyticsOrderItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // FETCH ANALYTICS DATA
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchAnalytics = async () => {
      if (storeLoading) return;

      if (!selectedStore) {
        setOrders([]);
        setOrderItems([]);
        setLoading(false);
        setError("Please select a store to view its analytics.");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const rangeStart = getRangeStart(dateRange);

        let orderQuery = supabase
          .from("orders")
          .select(
            "id, store_id, order_number, total, status, payment_status, payment_method, created_at"
          )
          .eq("store_id", selectedStore.id)
          .order("created_at", { ascending: true });

        if (rangeStart) {
          orderQuery = orderQuery.gte(
            "created_at",
            rangeStart.toISOString()
          );
        }

        const { data: orderData, error: orderError } =
          await orderQuery;

        if (orderError) throw orderError;

        const orderList = (orderData || []).map((order) => ({
          ...order,
          order_number: Number(order.order_number),
          total: Number(order.total),
        })) as AnalyticsOrder[];

        const orderIds = orderList.map((order) => order.id);

        let itemList: AnalyticsOrderItem[] = [];

        if (orderIds.length > 0) {
          const {
            data: itemData,
            error: itemError,
          } = await supabase
            .from("order_items")
            .select(
              "id, order_id, product_name, quantity, unit_price, subtotal"
            )
            .in("order_id", orderIds);

          if (itemError) throw itemError;

          itemList = (itemData || []).map((item) => ({
            ...item,
            quantity: Number(item.quantity),
            unit_price: Number(item.unit_price),
            subtotal: Number(item.subtotal),
          })) as AnalyticsOrderItem[];
        }

        if (cancelled) return;

        setOrders(orderList);
        setOrderItems(itemList);
      } catch (err) {
        console.error("Failed to load analytics:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load analytics data."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchAnalytics();

    return () => {
      cancelled = true;
    };
  }, [selectedStore?.id, dateRange, storeLoading]);

  // ==========================================
  // PAID ORDERS
  // ==========================================

  const paidOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.payment_status === "paid" &&
          order.status !== "cancelled"
      ),
    [orders]
  );

  const paidOrderIds = useMemo(
    () => new Set(paidOrders.map((order) => order.id)),
    [paidOrders]
  );

  const paidOrderItems = useMemo(
    () =>
      orderItems.filter((item) => paidOrderIds.has(item.order_id)),
    [orderItems, paidOrderIds]
  );

  // ==========================================
  // OVERVIEW STATISTICS
  // ==========================================

  const totalRevenue = useMemo(
    () =>
      paidOrders.reduce((total, order) => total + order.total, 0),
    [paidOrders]
  );

  const totalOrders = orders.length;

  const paidOrderCount = paidOrders.length;

  const averageOrderValue =
    paidOrderCount > 0 ? totalRevenue / paidOrderCount : 0;

  const totalProductsSold = paidOrderItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // ==========================================
  // SALES CHART
  // ==========================================

  const chartData = useMemo(() => {
    const monthly = dateRange === "all";

    const grouped = new Map<string, number>();

    paidOrders.forEach((order) => {
      const key = getDateKey(order.created_at, monthly);

      grouped.set(
        key,
        (grouped.get(key) || 0) + order.total
      );
    });

    return Array.from(grouped.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, revenue]) => ({
        key,
        label: formatChartLabel(key, monthly),
        revenue,
      })) as ChartPoint[];
  }, [paidOrders, dateRange]);

  const maxRevenue = Math.max(
    ...chartData.map((point) => point.revenue),
    1
  );

  // ==========================================
  // PRODUCT PERFORMANCE
  // ==========================================

  const topProducts = useMemo(() => {
    const grouped = new Map<string, ProductPerformance>();

    paidOrderItems.forEach((item) => {
      const existing = grouped.get(item.product_name);

      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += item.subtotal;
      } else {
        grouped.set(item.product_name, {
          name: item.product_name,
          quantity: item.quantity,
          revenue: item.subtotal,
        });
      }
    });

    return Array.from(grouped.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [paidOrderItems]);

  // ==========================================
  // ORDER STATUS BREAKDOWN
  // ==========================================

  const statusBreakdown = useMemo(() => {
    const statuses = [
      "pending",
      "confirmed",
      "preparing",
      "ready",
      "delivering",
      "completed",
      "cancelled",
    ];

    return statuses.map((status) => ({
      status,
      count: orders.filter((order) => order.status === status).length,
    }));
  }, [orders]);

  // ==========================================
  // PAYMENT METHOD BREAKDOWN
  // ==========================================

  const paymentBreakdown = useMemo(() => {
    const grouped = new Map<string, number>();

    paidOrders.forEach((order) => {
      const method = order.payment_method || "Unspecified";

      grouped.set(method, (grouped.get(method) || 0) + 1);
    });

    return Array.from(grouped.entries())
      .map(([method, count]) => ({ method, count }))
      .sort((a, b) => b.count - a.count);
  }, [paidOrders]);

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loading || storeLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <RefreshCw
          size={30}
          className="animate-spin text-orange-500 mb-4"
        />

        <p className="text-sm text-gray-500">
          Loading store analytics...
        </p>
      </div>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (error) {
    return (
      <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
        <ChartNoAxesCombined
          size={34}
          className="mx-auto text-orange-400 mb-4"
        />

        <h3 className="font-semibold text-gray-800">
          Unable to load analytics
        </h3>

        <p className="text-sm text-red-500 mt-2">{error}</p>

        <button
          type="button"
          onClick={() => setDateRange((current) => current)}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  }

  // ==========================================
  // EMPTY STATE
  // ==========================================

  const hasOrders = orders.length > 0;

  // ==========================================
  // MAIN RENDER
  // ==========================================

  return (
    <div className="space-y-6">
      {/* DATE FILTER */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">
            Performance overview for
          </p>

          <h2 className="font-bold text-gray-900 text-lg mt-1">
            {selectedStore?.name}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <CalendarDays size={17} className="text-gray-400" />

          <select
            value={dateRange}
            onChange={(event) =>
              setDateRange(event.target.value as DateRange)
            }
            className="w-full sm:w-auto px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 outline-none focus:border-orange-400"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </div>
      </div>

      {/* OVERVIEW CARDS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
              <Wallet size={21} />
            </div>

            <TrendingUp size={18} className="text-green-500" />
          </div>

          <p className="text-sm text-gray-500 mt-4">
            Total Revenue
          </p>

          <h3 className="text-2xl font-bold text-gray-900 mt-1">
            {formatPrice(totalRevenue)}
          </h3>

          <p className="text-xs text-gray-400 mt-2">
            From paid, non-cancelled orders
          </p>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShoppingCart size={21} />
          </div>

          <p className="text-sm text-gray-500 mt-4">
            Total Orders
          </p>

          <h3 className="text-2xl font-bold text-gray-900 mt-1">
            {formatNumber(totalOrders)}
          </h3>

          <p className="text-xs text-gray-400 mt-2">
            Includes all order statuses
          </p>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Receipt size={21} />
          </div>

          <p className="text-sm text-gray-500 mt-4">
            Average Order Value
          </p>

          <h3 className="text-2xl font-bold text-gray-900 mt-1">
            {formatPrice(averageOrderValue)}
          </h3>

          <p className="text-xs text-gray-400 mt-2">
            Based on paid orders
          </p>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Package size={21} />
          </div>

          <p className="text-sm text-gray-500 mt-4">
            Products Sold
          </p>

          <h3 className="text-2xl font-bold text-gray-900 mt-1">
            {formatNumber(totalProductsSold)}
          </h3>

          <p className="text-xs text-gray-400 mt-2">
            Units from paid orders
          </p>
        </div>
      </div>

      {/* SALES PERFORMANCE */}

      <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-7">
          <div>
            <h3 className="font-bold text-gray-900">
              Sales Performance
            </h3>

            <p className="text-xs text-gray-400 mt-1">
              Revenue from paid orders over time
            </p>
          </div>

          <span className="text-sm font-bold text-green-600">
            {formatPrice(totalRevenue)}
          </span>
        </div>

        {!hasOrders || chartData.length === 0 ? (
          <div className="py-16 text-center">
            <ChartNoAxesCombined
              size={30}
              className="mx-auto text-gray-300 mb-3"
            />

            <p className="text-sm font-medium text-gray-600">
              No sales data yet
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Paid orders will appear in this chart.
            </p>
          </div>
        ) : (
          <>
            <div className="h-56 flex items-end gap-2 sm:gap-3 border-b border-gray-100 pb-2">
              {chartData.map((point) => {
                const height = Math.max(
                  (point.revenue / maxRevenue) * 100,
                  3
                );

                return (
                  <div
                    key={point.key}
                    className="flex-1 min-w-0 h-full flex flex-col justify-end items-center group"
                    title={`${point.label}: ${formatPrice(point.revenue)}`}
                  >
                    <span className="text-[10px] text-gray-500 mb-2 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {formatPrice(point.revenue)}
                    </span>

                    <div
                      className="w-full max-w-12 rounded-t-md bg-orange-400 hover:bg-orange-500 transition-colors"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2 sm:gap-3 mt-3">
              {chartData.map((point, index) => {
                const showLabel =
                  chartData.length <= 7 ||
                  index === 0 ||
                  index === chartData.length - 1 ||
                  index % Math.ceil(chartData.length / 5) === 0;

                return (
                  <div
                    key={point.key}
                    className="flex-1 min-w-0 text-center"
                  >
                    <span className="text-[10px] text-gray-400 whitespace-nowrap">
                      {showLabel ? point.label : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* PRODUCT PERFORMANCE + ORDER STATUS */}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* TOP PRODUCTS */}

        <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Package size={20} />
            </div>

            <div>
              <h3 className="font-bold text-gray-900">
                Best-Selling Products
              </h3>

              <p className="text-xs text-gray-400 mt-1">
                Ranked by units sold
              </p>
            </div>
          </div>

          {topProducts.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-gray-400">
                No paid product sales yet.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {topProducts.map((product, index) => {
                const maxQuantity = Math.max(
                  ...topProducts.map((item) => item.quantity),
                  1
                );

                return (
                  <div key={product.name}>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center text-xs font-bold shrink-0">
                          {index + 1}
                        </span>

                        <span className="text-sm font-semibold text-gray-700 truncate">
                          {product.name}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-gray-800">
                          {product.quantity} sold
                        </p>

                        <p className="text-[11px] text-gray-400">
                          {formatPrice(product.revenue)}
                        </p>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-orange-400"
                        style={{
                          width: `${(product.quantity / maxQuantity) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ORDER STATUS */}

        <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShoppingCart size={20} />
            </div>

            <div>
              <h3 className="font-bold text-gray-900">
                Order Status
              </h3>

              <p className="text-xs text-gray-400 mt-1">
                Distribution of all orders
              </p>
            </div>
          </div>

          {!hasOrders ? (
            <div className="py-10 text-center">
              <p className="text-sm text-gray-400">
                No orders to display.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {statusBreakdown.map((item) => {
                const percentage =
                  totalOrders > 0
                    ? (item.count / totalOrders) * 100
                    : 0;

                return (
                  <div key={item.status}>
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            statusColors[item.status]
                          }`}
                        />

                        <span className="text-sm text-gray-600">
                          {statusLabels[item.status]}
                        </span>
                      </div>

                      <span className="text-sm font-semibold text-gray-800">
                        {item.count}
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          statusColors[item.status]
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* PAYMENT METHODS */}

      <div className="bg-white border border-gray-100 rounded-2xl p-5 md:p-7">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
            <CreditCard size={20} />
          </div>

          <div>
            <h3 className="font-bold text-gray-900">
              Payment Methods
            </h3>

            <p className="text-xs text-gray-400 mt-1">
              Paid orders grouped by payment method
            </p>
          </div>
        </div>

        {paymentBreakdown.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-gray-400">
              No paid orders to display.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paymentBreakdown.map((item) => (
              <div
                key={item.method}
                className="rounded-xl bg-gray-50 p-4"
              >
                <p className="text-xs text-gray-400 uppercase tracking-wide">
                  {item.method.replaceAll("_", " ")}
                </p>

                <p className="text-2xl font-bold text-gray-900 mt-2">
                  {item.count}
                </p>

                <p className="text-xs text-gray-400 mt-1">
                  {item.count === 1 ? "paid order" : "paid orders"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* EMPTY DATA NOTICE */}

      {!hasOrders && (
        <div className="rounded-xl border border-dashed border-gray-200 p-5 text-center">
          <p className="text-sm font-medium text-gray-600">
            Your analytics are ready!
          </p>

          <p className="text-xs text-gray-400 mt-1">
            Once customers place orders, your store performance
            will appear here.
          </p>
        </div>
      )}

      {/* FOOTNOTE */}

      <p className="text-xs text-gray-400 text-center">
        Analytics are calculated from orders belonging to this
        selected store and the selected date range.
      </p>
    </div>
  );
}

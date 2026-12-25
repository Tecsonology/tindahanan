
import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router";
import {
  Wallet,
  ShoppingCart,
  Package,
  Users,
  ArrowUpRight,
  Plus,
  ExternalLink,
  Store,
  Loader2,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  CheckCircle,
  Clock,
  XCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useDashboardStore } from "../components/dashboard/DashboardStoreContext";

interface OrderRecord {
  id: string;
  store_id: string;
  order_number: number;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  total: number;
  status: string;
  payment_status: string;
  created_at: string;
}

interface MonthlyRevenue {
  label: string;
  revenue: number;
}

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(amount);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getCustomerKey(order: OrderRecord) {
  if (order.customer_phone?.trim()) {
    return `phone:${order.customer_phone.trim().toLowerCase()}`;
  }

  if (order.customer_email?.trim()) {
    return `email:${order.customer_email.trim().toLowerCase()}`;
  }

  return `name:${order.customer_name.trim().toLowerCase()}`;
}

function DashboardPage() {
  const {
    stores,
    overviewStoreId,
    setOverviewStoreId,
    loading: storeLoading,
  } = useDashboardStore();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [productCount, setProductCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const storeIds = useMemo(
    () => stores.map((store) => store.id),
    [stores]
  );

  const selectedOverviewStore = stores.find(
    (store) => store.id === overviewStoreId
  );

  const selectedStoreName =
    overviewStoreId === "all"
      ? "All Stores"
      : selectedOverviewStore?.name || "All Stores";

  const fetchDashboardData = useCallback(async () => {
    if (storeLoading) return;

    if (storeIds.length === 0) {
      setOrders([]);
      setProductCount(0);
      setError("");
      setIsLoading(false);
      return;
    }

    const targetStoreIds =
      overviewStoreId === "all"
        ? storeIds
        : storeIds.includes(overviewStoreId)
          ? [overviewStoreId]
          : storeIds;

    try {
      setIsLoading(true);
      setError("");

      const [ordersResult, productsResult] = await Promise.all([
        supabase
          .from("orders")
          .select(
            "id, store_id, order_number, customer_name, customer_phone, customer_email, total, status, payment_status, created_at"
          )
          .in("store_id", targetStoreIds)
          .order("created_at", { ascending: false }),

        supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .in("store_id", targetStoreIds),
      ]);

      if (ordersResult.error) throw ordersResult.error;
      if (productsResult.error) throw productsResult.error;

      setOrders((ordersResult.data || []) as OrderRecord[]);
      setProductCount(productsResult.count || 0);
    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard data."
      );
    } finally {
      setIsLoading(false);
    }
  }, [storeLoading, storeIds, overviewStoreId]);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData, refreshKey]);

  const completedOrders = useMemo(
    () => orders.filter((order) => order.status === "completed"),
    [orders]
  );

  const totalRevenue = useMemo(
    () =>
      completedOrders.reduce(
        (total, order) => total + Number(order.total || 0),
        0
      ),
    [completedOrders]
  );

  const totalCustomers = useMemo(
    () => new Set(orders.map(getCustomerKey)).size,
    [orders]
  );

  const recentOrders = orders.slice(0, 5);

  const monthlyRevenue = useMemo(() => {
    const now = new Date();
    const months: MonthlyRevenue[] = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - i,
        1
      );

      const revenue = completedOrders
        .filter((order) => {
          const orderDate = new Date(order.created_at);

          return (
            orderDate.getFullYear() === date.getFullYear() &&
            orderDate.getMonth() === date.getMonth()
          );
        })
        .reduce(
          (total, order) => total + Number(order.total || 0),
          0
        );

      months.push({
        label: date.toLocaleDateString("en-PH", {
          month: "short",
        }),
        revenue,
      });
    }

    return months;
  }, [completedOrders]);

  const maxRevenue = Math.max(
    ...monthlyRevenue.map((month) => month.revenue),
    1
  );

  // Order status breakdown.
  const statusCounts = useMemo(() => {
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

  // Store-by-store performance.
  const storePerformance = useMemo(() => {
    const targetStores =
      overviewStoreId === "all"
        ? stores
        : stores.filter((store) => store.id === overviewStoreId);

    return targetStores
      .map((store) => {
        const storeOrders = orders.filter(
          (order) => order.store_id === store.id
        );

        const storeCompletedOrders = storeOrders.filter(
          (order) => order.status === "completed"
        );

        const revenue = storeCompletedOrders.reduce(
          (total, order) => total + Number(order.total || 0),
          0
        );

        return {
          ...store,
          orderCount: storeOrders.length,
          completedCount: storeCompletedOrders.length,
          revenue,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [stores, orders, overviewStoreId]);

  const stats = [
    {
      title: "Total Revenue",
      value: formatPrice(totalRevenue),
      description: "Total completed sales",
      icon: Wallet,
    },
    {
      title: "Total Orders",
      value: orders.length.toLocaleString("en-PH"),
      description: "Orders received",
      icon: ShoppingCart,
    },
    {
      title: "Products",
      value: productCount.toLocaleString("en-PH"),
      description: "Products across selected stores",
      icon: Package,
    },
    {
      title: "Customers",
      value: totalCustomers.toLocaleString("en-PH"),
      description: "Unique customers",
      icon: Users,
    },
  ];

  const handleRefresh = () => {
    setRefreshKey((current) => current + 1);
  };

  if (storeLoading || isLoading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-gray-400">
        <Loader2
          size={30}
          className="animate-spin text-orange-500 mb-3"
        />
        <p className="text-sm">Loading your business overview...</p>
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
        <Store size={38} className="mx-auto text-orange-500 mb-4" />

        <h2 className="text-lg font-bold text-gray-900">
          No stores yet
        </h2>

        <p className="text-sm text-gray-500 mt-2 mb-5">
          Create your first store to start managing your business.
        </p>

        <NavLink
          to="/createStore"
          className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-5 py-3 text-sm font-semibold"
        >
          <Plus size={17} />
          Create a Store
        </NavLink>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* WELCOME */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-sm text-orange-500 font-semibold mb-2">
            YOUR BUSINESS AT A GLANCE
          </p>

          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900">
            Dashboard Overview
          </h1>

          <p className="text-sm text-gray-500 mt-2">
            Here's what's happening across your business.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {/* OVERVIEW STORE FILTER */}
          <select
            value={overviewStoreId}
            onChange={(event) =>
              setOverviewStoreId(event.target.value)
            }
            className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 outline-none focus:border-orange-400"
          >
            <option value="all">All Stores</option>

            {stores.map((store) => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <NavLink
            to="/createStore"
            className="flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-4 py-3 text-sm font-semibold transition"
          >
            <Plus size={17} />
            New Store
          </NavLink>
        </div>
      </section>

      {/* SELECTED OVERVIEW */}
      <div className="flex items-center gap-3 bg-orange-50 border border-orange-100 rounded-xl px-4 py-3">
        <Store size={19} className="text-orange-500" />

        <div>
          <p className="text-xs text-orange-600">
            Showing reports for
          </p>
          <p className="text-sm font-bold text-gray-800">
            {selectedStoreName}
          </p>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl p-4 text-red-600">
          <AlertCircle size={19} className="shrink-0 mt-0.5" />

          <div className="flex-1">
            <p className="text-sm font-semibold">
              Unable to load dashboard data
            </p>
            <p className="text-xs mt-1">{error}</p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="text-xs font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* STAT CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="bg-white border border-gray-100 rounded-2xl p-5 md:p-6 hover:shadow-sm transition"
            >
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">{stat.title}</p>

                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
                  <Icon size={20} />
                </div>
              </div>

              <h2 className="text-2xl font-bold text-gray-900 mt-5">
                {stat.value}
              </h2>

              <p className="text-xs text-gray-400 mt-2">
                {stat.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* REVENUE AND QUICK ACTIONS */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* REVENUE CHART */}
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-2xl p-6">
          <div className="flex justify-between items-start gap-3 mb-6">
            <div>
              <h2 className="font-bold text-gray-900">
                Revenue Overview
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Completed sales over the last six months
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-gray-400">Total revenue</p>
              <p className="text-sm font-bold text-gray-900 mt-1">
                {formatPrice(totalRevenue)}
              </p>
            </div>
          </div>

          {completedOrders.length === 0 ? (
            <div className="h-[250px] flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200">
              <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center mb-3">
                <Wallet className="text-orange-500" size={22} />
              </div>

              <p className="text-sm font-semibold text-gray-700">
                No revenue data yet
              </p>

              <p className="text-xs text-gray-400 mt-1 text-center px-4">
                Completed orders will appear in your revenue chart.
              </p>
            </div>
          ) : (
            <div className="h-[250px] flex items-end gap-3 sm:gap-5 border-b border-gray-100 px-2 pt-5">
              {monthlyRevenue.map((month, index) => {
                const height =
                  month.revenue > 0
                    ? Math.max(
                        (month.revenue / maxRevenue) * 100,
                        5
                      )
                    : 0;

                return (
                  <div
                    key={`${month.label}-${index}`}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-3 min-w-0"
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        title={formatPrice(month.revenue)}
                        className="w-full max-w-[55px] bg-orange-400 hover:bg-orange-500 rounded-t-lg transition-all"
                        style={{ height: `${height}%` }}
                      />
                    </div>

                    <span className="text-[11px] text-gray-400 pb-2">
                      {month.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* QUICK ACTIONS */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6">
          <h2 className="font-bold text-gray-900">Quick Actions</h2>

          <p className="text-xs text-gray-400 mt-1 mb-6">
            Shortcuts to manage your business.
          </p>

          <div className="space-y-3">
            {[
              {
                title: "Create a store",
                description: "Set up a new online store",
                path: "/createStore",
                icon: Store,
              },
              {
                title: "Manage products",
                description: "Add or update products",
                path: "/dashboard/products",
                icon: Package,
              },
              {
                title: "View orders",
                description: "Check customer orders",
                path: "/dashboard/orders",
                icon: ShoppingCart,
              },
            ].map((action) => {
              const Icon = action.icon;

              return (
                <NavLink
                  key={action.title}
                  to={action.path}
                  className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-orange-200 hover:bg-orange-50/50 transition group"
                >
                  <div className="w-10 h-10 rounded-lg bg-gray-50 group-hover:bg-orange-100 flex items-center justify-center text-gray-500 group-hover:text-orange-500 transition">
                    <Icon size={19} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">
                      {action.title}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">
                      {action.description}
                    </p>
                  </div>

                  <ArrowUpRight
                    size={17}
                    className="text-gray-400 group-hover:text-orange-500"
                  />
                </NavLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* STORE PERFORMANCE */}
      <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="p-6">
          <h2 className="font-bold text-gray-900">
            Store Performance
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Revenue and orders for each store.
          </p>
        </div>

        {storePerformance.length === 0 ? (
          <div className="border-t border-gray-100 py-10 text-center text-sm text-gray-400">
            No store performance data available.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-400 text-xs">
                <tr>
                  <th className="px-6 py-4">Store</th>
                  <th className="px-6 py-4">Total Orders</th>
                  <th className="px-6 py-4">Completed</th>
                  <th className="px-6 py-4">Revenue</th>
                </tr>
              </thead>

              <tbody>
                {storePerformance.map((store) => (
                  <tr
                    key={store.id}
                    className="border-t border-gray-100 hover:bg-gray-50/50"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {store.logo ? (
                          <img
                            src={store.logo}
                            alt={store.name}
                            className="w-9 h-9 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                            <Store size={17} />
                          </div>
                        )}

                        <div>
                          <p className="font-semibold text-gray-800">
                            {store.name}
                          </p>
                          <p className="text-xs text-gray-400">
                            /t/{store.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-gray-600">
                      {store.orderCount}
                    </td>

                    <td className="px-6 py-4 text-gray-600">
                      {store.completedCount}
                    </td>

                    <td className="px-6 py-4 font-semibold text-gray-800">
                      {formatPrice(store.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ORDER STATUS REPORT */}
      <section className="bg-white border border-gray-100 rounded-2xl p-6">
        <div className="mb-5">
          <h2 className="font-bold text-gray-900">
            Order Status Report
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Breakdown of all orders for {selectedStoreName}.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {statusCounts.map((item) => {
            const statusStyle: Record<
              string,
              { bg: string; text: string; icon: typeof Clock }
            > = {
              pending: {
                bg: "bg-yellow-50",
                text: "text-yellow-600",
                icon: Clock,
              },
              confirmed: {
                bg: "bg-blue-50",
                text: "text-blue-600",
                icon: CheckCircle,
              },
              preparing: {
                bg: "bg-orange-50",
                text: "text-orange-600",
                icon: Clock,
              },
              ready: {
                bg: "bg-purple-50",
                text: "text-purple-600",
                icon: CheckCircle,
              },
              delivering: {
                bg: "bg-indigo-50",
                text: "text-indigo-600",
                icon: TrendingUp,
              },
              completed: {
                bg: "bg-green-50",
                text: "text-green-600",
                icon: CheckCircle,
              },
              cancelled: {
                bg: "bg-red-50",
                text: "text-red-600",
                icon: XCircle,
              },
            };

            const style = statusStyle[item.status];
            const Icon = style.icon;

            return (
              <div
                key={item.status}
                className="border border-gray-100 rounded-xl p-4"
              >
                <div
                  className={`w-9 h-9 rounded-lg ${style.bg} ${style.text} flex items-center justify-center mb-3`}
                >
                  <Icon size={18} />
                </div>

                <p className="text-xl font-bold text-gray-900">
                  {item.count}
                </p>

                <p className="text-xs text-gray-400 capitalize mt-1">
                  {item.status}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* RECENT ORDERS */}
      <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="p-6 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-900">Recent Orders</h2>
            <p className="text-xs text-gray-400 mt-1">
              Latest transactions across {selectedStoreName}.
            </p>
          </div>

          <NavLink
            to="/dashboard/orders"
            className="text-xs font-semibold text-orange-500 hover:text-orange-600 flex items-center gap-1"
          >
            View all
            <ArrowUpRight size={15} />
          </NavLink>
        </div>

        {recentOrders.length === 0 ? (
          <div className="border-t border-gray-100 py-14 text-center">
            <div className="w-14 h-14 rounded-full bg-gray-50 mx-auto flex items-center justify-center mb-3">
              <ShoppingCart className="text-gray-300" size={25} />
            </div>

            <p className="text-sm font-semibold text-gray-700">
              No orders yet
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Customer orders will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-400 text-xs">
                <tr>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Store</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => {
                  const store = stores.find(
                    (item) => item.id === order.store_id
                  );

                  return (
                    <tr
                      key={order.id}
                      className="border-t border-gray-100 hover:bg-gray-50/50"
                    >
                      <td className="px-6 py-4 font-semibold text-gray-700">
                        #{order.order_number}
                      </td>

                      <td className="px-6 py-4 text-gray-600">
                        {store?.name || "Unknown store"}
                      </td>

                      <td className="px-6 py-4 text-gray-600">
                        {order.customer_name}
                      </td>

                      <td className="px-6 py-4 text-gray-500">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="px-6 py-4 font-semibold text-gray-800">
                        {formatPrice(Number(order.total || 0))}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                            order.status === "completed"
                              ? "bg-green-50 text-green-600"
                              : order.status === "cancelled"
                                ? "bg-red-50 text-red-600"
                                : order.status === "delivering"
                                  ? "bg-blue-50 text-blue-600"
                                  : "bg-orange-50 text-orange-600"
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* BOTTOM INFORMATION */}
      <section className="bg-[#202020] rounded-2xl p-6 md:p-8 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div>
          <p className="text-orange-400 text-xs font-bold tracking-widest mb-2">
            MINEYU FOR YOUR BUSINESS
          </p>

          <h2 className="text-xl md:text-2xl font-bold">
            Your business, your space.
          </h2>

          <p className="text-sm text-gray-400 mt-2">
            Build and manage your online store with MineYu.
          </p>
        </div>

        <NavLink
          to="/dashboard/store"
          className="bg-orange-500 hover:bg-orange-600 px-5 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 transition"
        >
          Manage my store
          <ExternalLink size={16} />
        </NavLink>
      </section>
    </div>
  );
}

export default DashboardPage;

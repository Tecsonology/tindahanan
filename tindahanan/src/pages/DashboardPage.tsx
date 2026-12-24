
import { NavLink } from "react-router";
import {
  Wallet,
  ShoppingCart,
  Package,
  Users,
  ArrowUpRight,
  Plus,
  ExternalLink,
  MoreHorizontal,
  CalendarDays,
  Store,
} from "lucide-react";

const stats = [
  {
    title: "Total Revenue",
    value: "₱0.00",
    description: "Total completed sales",
    icon: Wallet,
  },
  {
    title: "Total Orders",
    value: "0",
    description: "Orders received",
    icon: ShoppingCart,
  },
  {
    title: "Products",
    value: "0",
    description: "Products in your store",
    icon: Package,
  },
  {
    title: "Customers",
    value: "0",
    description: "Unique customers",
    icon: Users,
  },
];

const recentOrders: {
  id: string;
  customer: string;
  date: string;
  amount: string;
  status: string;
}[] = [];

function DashboardPage() {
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
            Welcome to MineYu! Here's what's happening with your store.
          </p>
        </div>

        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-600">
            <CalendarDays size={17} />
            This month
          </button>

          <NavLink
            to="/createStore"
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-4 py-3 text-sm font-semibold transition"
          >
            <Plus size={17} />
            New Store
          </NavLink>
        </div>
      </section>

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
                <p className="text-sm text-gray-500">
                  {stat.title}
                </p>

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

      {/* CHART AND QUICK ACTIONS */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* SALES CHART */}
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-2xl p-6">
          <div className="flex justify-between items-start gap-3 mb-6">
            <div>
              <h2 className="font-bold text-gray-900">
                Revenue Overview
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Your store's revenue performance
              </p>
            </div>

            <button
              type="button"
              className="text-gray-400 hover:text-gray-700"
            >
              <MoreHorizontal size={21} />
            </button>
          </div>

          <div className="h-[250px] flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200">
            <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center mb-3">
              <Wallet className="text-orange-500" size={22} />
            </div>

            <p className="text-sm font-semibold text-gray-700">
              No revenue data yet
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Your sales chart will appear here once you receive orders.
            </p>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6">
          <h2 className="font-bold text-gray-900">
            Quick Actions
          </h2>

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

      {/* RECENT ORDERS */}
      <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="p-6 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-900">
              Recent Orders
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Keep track of your latest transactions.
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
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-t border-gray-100">
                    <td className="px-6 py-4">{order.id}</td>
                    <td className="px-6 py-4">{order.customer}</td>
                    <td className="px-6 py-4">{order.date}</td>
                    <td className="px-6 py-4">{order.amount}</td>
                    <td className="px-6 py-4">{order.status}</td>
                  </tr>
                ))}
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

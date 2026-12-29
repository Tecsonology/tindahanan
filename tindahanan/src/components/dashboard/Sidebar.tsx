import { NavLink, useNavigate } from "react-router";
import {
  LayoutDashboard,
  Store,
  Package,
  Tags,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  Settings,
  CreditCard,
  Plus,
  X,
  Sparkles,
  ChevronRight,
  ChefHat,
  Crown,
} from "lucide-react";

import { useDashboardStore } from "./DashboardStoreContext";

interface DashboardSidebarProps {
  open: boolean;
  onClose: () => void;
}

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
      { name: "My Store", path: "/dashboard/store", icon: Store },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Products", path: "/dashboard/products", icon: Package },
      { name: "Categories", path: "/dashboard/categories", icon: Tags },
      { name: "Orders", path: "/dashboard/orders", icon: ShoppingCart },
      {
        name: "Kitchen Display",
        path: "/dashboard/kitchen",
        icon: ChefHat,
      },
      { name: "Customers", path: "/dashboard/customers", icon: Users },
    ],
  },
  {
    title: "BUSINESS",
    items: [
      {
        name: "Analytics",
        path: "/dashboard/analytics",
        icon: ChartNoAxesCombined,
      },
      {
        name: "Payment Settings",
        path: "/dashboard/payments",
        icon: CreditCard,
      },
      { name: "Settings", path: "/dashboard/settings", icon: Settings },
    ],
  },
];

function DashboardSidebar({ open, onClose }: DashboardSidebarProps) {



  const navigate = useNavigate();
const { selectedStore } = useDashboardStore();

const currentPlan = selectedStore?.plan ?? "starter";

const planDetails: Record<string, { label: string; color: string }> = {
  free: {
    label: "Free Plan",
    color: "bg-zinc-100 text-zinc-600",
  },
  pro: {
    label: "Pro Plan",
    color: "bg-orange-100 text-orange-700",
  },
  business: {
    label: "Business Plan",
    color: "bg-purple-100 text-purple-700",
  },
};

const activePlan = planDetails[currentPlan.toLowerCase()] ?? {
  label: `${currentPlan} Plan`,
  color: "bg-zinc-100 text-zinc-600",
};

  return (
    <>
      {/* MOBILE OVERLAY */}
      <div
        className={`fixed inset-0 z-40 bg-zinc-950/50 backdrop-blur-[2px] transition-opacity duration-300 md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-zinc-200/80 bg-white/95 backdrop-blur-xl shadow-2xl shadow-zinc-900/10 transition-transform duration-300 ease-out md:translate-x-0 md:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* BRAND */}
        <div className="flex h-[74px] shrink-0 items-center justify-between border-b border-zinc-100 px-5">
          <NavLink
            to="/dashboard"
            onClick={onClose}
            className="group flex items-center gap-3"
          >
            <img src="/flat-logo.png" alt="" className="w-10" />

            <div className="leading-none">
              <span className="text-[20px] font-extrabold tracking-tight text-zinc-900">
                Mine<span className="text-orange-500">Yu</span>
              </span>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                Merchant Hub
              </p>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900 md:hidden"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* CURRENT STORE PLAN */}
<div className="px-4 pt-4">
  <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/80 p-3">
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
        <Crown size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Current Plan
        </p>

        <p className="truncate text-sm font-bold text-zinc-900">
          {activePlan.label}
        </p>
      </div>
    </div>

    <span
      className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${activePlan.color}`}
    >
      {currentPlan.toUpperCase()}
    </span>
  </div>
</div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-3.5 py-6">
          {navigation.map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/dashboard"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition-all duration-200 ${
                          isActive
                            ? "bg-orange-500/10 font-semibold text-orange-600"
                            : "font-medium text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-orange-500"
                              aria-hidden="true"
                            />
                          )}

                          <span className="flex items-center gap-3">
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-200 ${
                                isActive
                                  ? "bg-white text-orange-600 shadow-sm shadow-orange-500/10"
                                  : "text-zinc-400 group-hover:bg-white group-hover:text-zinc-800 group-hover:shadow-sm"
                              }`}
                            >
                              <Icon size={17} strokeWidth={1.9} />
                            </span>
                            {item.name}
                          </span>

                          {isActive && (
                            <ChevronRight
                              size={14}
                              className="text-orange-400"
                              aria-hidden="true"
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* BOTTOM CTA */}
        <div className="border-t border-zinc-100 p-4">
          <div className="relative mb-3 overflow-hidden rounded-2xl border border-orange-200/70 bg-gradient-to-br from-orange-50 via-amber-50/60 to-white p-4">
            <div
              className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-orange-400/15 blur-xl"
              aria-hidden="true"
            />
            <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600">
              <Sparkles size={14} />
            </div>
            <p className="text-[13px] font-bold text-zinc-900">
              Grow your business
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
              Unlock more tools and manage multiple storefronts with MineYu.
            </p>
          </div>
       
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate("/createStore");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 py-3 text-[13px] font-semibold text-white shadow-md shadow-orange-500/20 transition-all duration-200 hover:brightness-105 hover:shadow-lg hover:shadow-orange-500/25 active:scale-[0.98]"
          >
            <Plus size={16} strokeWidth={2.5} />
            Create New Store
          </button>
        </div>
      </aside>
    </>
  );
}

export default DashboardSidebar;
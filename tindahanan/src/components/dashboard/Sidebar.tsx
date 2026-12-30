import { NavLink, useNavigate } from "react-router";
import {
  LayoutDashboard,
  Store,
  Package,
  Tags,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  CreditCard,
  Plus,
  X,
  Sparkles,
  ChevronRight,
  ChefHat,
  Crown,
  Loader2,
  LockKeyhole,
  UserRound,
  Settings,
  Menu,
} from "lucide-react";

import { useDashboardStore } from "./DashboardStoreContext";
import type { StorePlan } from "../../types";

interface DashboardSidebarProps {
  open: boolean;
  onClose: () => void;
  onOpen?: () => void; // Optional callback to trigger the full drawer from the bottom bar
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
    ],
  },
  {
    title: "SETTINGS",
    items: [
      {
        name: "Settings Overview",
        path: "/dashboard/settings",
        icon: Settings,
        end: true,
      },
      {
        name: "Subscription",
        path: "/dashboard/settings/subscription",
        icon: Crown,
        end: false,
      },
      {
        name: "My Account",
        path: "/dashboard/settings/account",
        icon: UserRound,
        end: false,
      },
    ],
  },
];

// Primary quick-access items for the mobile bottom bar
const mobileBottomNav = [
  { name: "Overview", path: "/dashboard", icon: LayoutDashboard, end: true },
  { name: "Store", path: "/dashboard/store", icon: Store },
  { name: "Products", path: "/dashboard/products", icon: Package },
  { name: "Orders", path: "/dashboard/orders", icon: ShoppingCart },
];

const planDetails: Record<
  StorePlan,
  {
    label: string;
    color: string;
    iconColor: string;
  }
> = {
  free: {
    label: "Free Plan",
    color: "bg-zinc-100 text-zinc-600",
    iconColor: "bg-zinc-100 text-zinc-600",
  },
  starter: {
    label: "Starter Plan",
    color: "bg-blue-100 text-blue-700",
    iconColor: "bg-blue-100 text-blue-700",
  },
  pro: {
    label: "Pro Plan",
    color: "bg-orange-100 text-orange-700",
    iconColor: "bg-orange-100 text-orange-700",
  },
};

function DashboardSidebar({
  open,
  onClose,
  onOpen,
}: DashboardSidebarProps) {
  const navigate = useNavigate();

  const {
    accountPlan,
    subscriptionStatus,
    ownedStoreCount,
    storeLimit,
    remainingStoreSlots,
    canCreateStore,
    subscriptionLoading,
    loading,
  } = useDashboardStore();

  const currentPlan: StorePlan = accountPlan ?? "free";
  const activePlan = planDetails[currentPlan];

  const isAtLimit = ownedStoreCount >= storeLimit;

  const handleCreateStore = () => {
    if (!canCreateStore) return;

    onClose();
    navigate("/createStore");
  };

  return (
    <>
      {/* MOBILE OVERLAY (for full drawer) */}
      <div
        className={`fixed inset-0 z-40 bg-zinc-950/50 backdrop-blur-[2px] transition-opacity duration-300 md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* DESKTOP SIDEBAR + MOBILE SLIDE-OVER DRAWER */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-zinc-200/80 bg-white/95 shadow-2xl shadow-zinc-900/10 backdrop-blur-xl transition-transform duration-300 ease-out md:translate-x-0 md:shadow-none ${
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
            <img
              src="/official-logo.webp"
              alt="MineYu"
              className="w-10"
            />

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

        {/* ACCOUNT SUBSCRIPTION */}
        <div className="px-4 pt-4">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${activePlan.iconColor}`}
                >
                  <Crown size={17} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Account Plan
                  </p>

                  <p className="truncate text-sm font-bold text-zinc-900">
                    {subscriptionLoading
                      ? "Loading plan..."
                      : activePlan.label}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${activePlan.color}`}
              >
                {currentPlan.toUpperCase()}
              </span>
            </div>

            {/* STORE USAGE */}
            <div className="mt-4 border-t border-zinc-200 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-500">
                  Store usage
                </span>

                <span className="text-[11px] font-bold text-zinc-800">
                  {loading ? "..." : `${ownedStoreCount} / ${storeLimit}`}
                </span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      storeLimit > 0
                        ? (ownedStoreCount / storeLimit) * 100
                        : 0
                    )}%`,
                  }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">
                  {subscriptionLoading || loading
                    ? "Checking allowance..."
                    : `${remainingStoreSlots} slot${
                        remainingStoreSlots !== 1 ? "s" : ""
                      } remaining`}
                </span>

                {subscriptionStatus === "active" && (
                  <span className="flex items-center gap-1 text-[9px] font-semibold text-green-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                    Active
                  </span>
                )}

                {subscriptionStatus &&
                  subscriptionStatus !== "active" && (
                    <span className="text-[9px] font-semibold text-red-600">
                      {subscriptionStatus.toUpperCase()}
                    </span>
                  )}
              </div>
            </div>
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
                      end={
                        "end" in item
                          ? item.end
                          : item.path === "/dashboard"
                      }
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
              {isAtLimit ? "Ready to grow?" : "Grow your business"}
            </p>

            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
              {isAtLimit
                ? "Upgrade your account to unlock additional storefronts."
                : "Manage more storefronts and grow your business with MineYu."}
            </p>
          </div>

          <button
            type="button"
            disabled={loading || subscriptionLoading || !canCreateStore}
            onClick={handleCreateStore}
            title={
              !canCreateStore
                ? "Your account cannot create another store right now."
                : "Create a new store"
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 py-3 text-[13px] font-semibold text-white shadow-md shadow-orange-500/20 transition-all duration-200 hover:brightness-105 hover:shadow-lg hover:shadow-orange-500/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          >
            {subscriptionLoading || loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : canCreateStore ? (
              <Plus size={16} strokeWidth={2.5} />
            ) : (
              <LockKeyhole size={16} />
            )}

            {subscriptionLoading || loading
              ? "Checking..."
              : canCreateStore
                ? "Create New Store"
                : isAtLimit
                  ? "Store Limit Reached"
                  : "Subscription Inactive"}
          </button>

          {isAtLimit && currentPlan !== "pro" && (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate("/dashboard/settings/subscription");
              }}
              className="mt-2 w-full text-center text-[11px] font-semibold text-orange-600 hover:text-orange-700"
            >
              Explore upgrade options
            </button>
          )}
        </div>
      </aside>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/80 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto flex h-16 max-w-lg items-center justify-around">
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[10px] font-semibold transition-colors ${
                    isActive
                      ? "text-orange-600"
                      : "text-zinc-500 hover:text-zinc-900"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute top-0 h-0.5 w-8 rounded-full bg-orange-500"
                        aria-hidden="true"
                      />
                    )}
                    <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          {onOpen && (
            <button
              type="button"
              onClick={onOpen}
              className="flex flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[10px] font-semibold text-zinc-500 transition-colors hover:text-zinc-900"
              aria-label="Open full menu"
            >
              <Menu size={20} strokeWidth={1.8} />
              <span>More</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
}

export default DashboardSidebar;

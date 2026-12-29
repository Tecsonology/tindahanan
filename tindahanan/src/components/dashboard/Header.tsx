
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import {
  Menu,
  Bell,
  Search,
  ChevronDown,
  LogOut,
  User,
  Store,
  Package,
  Tags,
  ShoppingCart,
  ChartNoAxesCombined,
  CreditCard,
  Settings,
  ExternalLink,
  X,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";

interface DashboardHeaderProps {
  onMenuClick: () => void;
}

interface AuthenticatedUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
    picture?: string;
  };
}

interface UnreadOrderPreview {
  id: string;
  order_number: number;
  customer_name: string;
  total: number;
  created_at: string;
}

const formatPhp = (value: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(value);

function DashboardHeader({ onMenuClick }: DashboardHeaderProps) {
  const navigate = useNavigate();

  const {
    stores,
    selectedStore,
    setSelectedStore,
    loading: storesLoading,
  } = useDashboardStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);

  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [unreadOrders, setUnreadOrders] = useState<UnreadOrderPreview[]>([]);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  // Authenticated account information
  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!mounted) return;

        if (error) {
          console.error("Unable to load authenticated user:", error);
          setAuthUser(null);
          return;
        }

        setAuthUser(data.user as AuthenticatedUser | null);
      } catch (error) {
        console.error("Unable to load authenticated user:", error);

        if (mounted) {
          setAuthUser(null);
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    };

    void loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      setAuthUser(session?.user as AuthenticatedUser | null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const accountName =
    authUser?.user_metadata?.full_name ||
    authUser?.user_metadata?.name ||
    authUser?.email?.split("@")[0] ||
    (authLoading ? "Loading account..." : "Account");

  const accountEmail = authUser?.email || "";

  const accountAvatar =
    authUser?.user_metadata?.avatar_url ||
    authUser?.user_metadata?.picture ||
    null;

  const accountInitial = accountName.charAt(0).toUpperCase() || "A";

  const accountRole =
    selectedStore?.role === "owner"
      ? "Store Owner"
      : selectedStore?.role === "admin"
        ? "Store Admin"
        : selectedStore?.role === "member"
          ? "Store Member"
          : "Account";

  const commands = useMemo(() => {
    const base = [
      {
        label: "Dashboard Overview",
        description: "Store summary & quick actions",
        path: "/dashboard",
        icon: Store,
      },
      {
        label: "Products",
        description: "Manage catalog, pricing & Excel import/export",
        path: "/dashboard/products",
        icon: Package,
      },
      {
        label: "Categories",
        description: "Organize product categories",
        path: "/dashboard/categories",
        icon: Tags,
      },
      {
        label: "Orders",
        description: "Incoming orders & fulfillment statuses",
        path: "/dashboard/orders",
        icon: ShoppingCart,
      },
      {
        label: "Analytics",
        description: "Revenue & sales performance",
        path: "/dashboard/analytics",
        icon: ChartNoAxesCombined,
      },
      {
        label: "Payment Settings",
        description: "PayMongo & GCash connection status",
        path: "/dashboard/payments",
        icon: CreditCard,
      },
      {
        label: "Account Settings",
        description: "Profile & workspace preferences",
        path: "/dashboard/settings",
        icon: Settings,
      },
    ];

    const q = searchQuery.trim().toLowerCase();

    if (!q) return base;

    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Keyboard shortcut: Ctrl+K / Cmd+K to open search, Esc to close
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMenuOpen(false);
        setNotificationsOpen(false);
        setSearchOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    setSelectedCommandIndex(0);
  }, [searchQuery, searchOpen]);

  // Fetch and subscribe to unread orders for the active store
  useEffect(() => {
    if (!selectedStore?.id) {
      setUnreadOrders([]);
      return;
    }

    let cancelled = false;
    const storeId = selectedStore.id;

    const loadUnreadOrders = async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, total, created_at")
        .eq("store_id", storeId)
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(8);

      if (cancelled || error) return;

      setUnreadOrders(
        (data || []).map((row) => ({
          id: String(row.id),
          order_number: Number(row.order_number),
          customer_name: String(row.customer_name ?? "Customer"),
          total: Number(row.total ?? 0),
          created_at: String(row.created_at ?? ""),
        }))
      );
    };

    void loadUnreadOrders();

    const channel = supabase
      .channel(`header-orders-${storeId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `store_id=eq.${storeId}`,
        },
        () => {
          void loadUnreadOrders();
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [selectedStore?.id]);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setAuthUser(null);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);

      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to log out. Please try again."
      );
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
    }
  };

  const handleStoreChange = (storeId: string) => {
    const store = stores.find((item) => item.id === storeId);

    if (store) {
      setSelectedStore(store);
    }
  };

  const handleSelectCommand = (path: string) => {
    setSearchOpen(false);
    setSearchQuery("");
    navigate(path);
  };

  const unreadCount = unreadOrders.length;

  return (
    <header className="sticky top-0 z-30 flex min-h-[78px] items-center justify-between gap-4 border-b border-gray-100 bg-white px-5 md:px-10">
      {/* Left side */}
      <div className="flex min-w-0 items-center gap-4">
        <button
          onClick={onMenuClick}
          className="text-gray-500 hover:text-gray-900 md:hidden"
          type="button"
          aria-label="Open navigation menu"
        >
          <Menu size={23} />
        </button>

        <div className="hidden shrink-0 sm:block">
          <p className="text-[11px] text-gray-400">MineYu Workspace</p>
          <p className="text-sm font-semibold text-gray-800">
            Store Management
          </p>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3 md:gap-5">
        {/* Search trigger */}
        <button
          onClick={() => {
            setMenuOpen(false);
            setNotificationsOpen(false);
            setSearchOpen(true);
          }}
          className="hidden items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-400 transition hover:bg-gray-50 lg:flex"
          type="button"
        >
          <Search size={15} />
          Search
          <span className="rounded bg-gray-100 px-1.5 py-1 text-[10px] text-gray-500">
            Ctrl K
          </span>
        </button>

        {/* Store selector */}
        <div className="relative">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 transition-colors hover:border-orange-300">
            {selectedStore?.logo ? (
              <img
                src={selectedStore.logo}
                alt={selectedStore.name}
                className="h-7 w-7 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-orange-500">
                <Store size={15} />
              </div>
            )}

            <select
              value={selectedStore?.id ?? ""}
              onChange={(event) => handleStoreChange(event.target.value)}
              disabled={storesLoading || stores.length === 0}
              className="max-w-[125px] cursor-pointer bg-transparent text-xs font-semibold text-gray-700 outline-none disabled:cursor-not-allowed sm:max-w-[180px]"
              aria-label="Select store"
            >
              {storesLoading && <option value="">Loading stores...</option>}

              {!storesLoading && stores.length === 0 && (
                <option value="">No stores</option>
              )}

              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>

            <ChevronDown
              size={14}
              className="pointer-events-none text-gray-400"
            />
          </div>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen(false);
              setNotificationsOpen((prev) => !prev);
            }}
            aria-expanded={notificationsOpen}
            aria-label="Order notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100"
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-13 z-50 w-80 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-gray-800">
                    Unread Orders
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {selectedStore?.name || "Select a store"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(false);
                    navigate("/dashboard/orders");
                  }}
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  View all
                </button>
              </div>

              {unreadOrders.length === 0 ? (
                <div className="px-4 py-7 text-center text-xs text-gray-400">
                  No unread orders right now.
                </div>
              ) : (
                <div className="max-h-72 divide-y divide-gray-50 overflow-y-auto">
                  {unreadOrders.map((order) => (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => {
                        setNotificationsOpen(false);
                        navigate("/dashboard/orders");
                      }}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-orange-50/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-gray-800">
                          Order #{order.order_number} · {order.customer_name}
                        </p>

                        <p className="mt-0.5 text-[11px] text-gray-400">
                          Tap to review & mark read
                        </p>
                      </div>

                      <span className="shrink-0 text-xs font-bold tabular-nums text-gray-900">
                        {formatPhp(order.total)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-gray-200" />

        {/* Authenticated account dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setNotificationsOpen(false);
              setSearchOpen(false);
              setMenuOpen((prev) => !prev);
            }}
            className="flex items-center gap-2"
            type="button"
            aria-expanded={menuOpen}
            aria-label="Open account menu"
          >
            {accountAvatar ? (
              <img
                src={accountAvatar}
                alt={accountName}
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-600">
                {accountInitial}
              </div>
            )}

            <div className="hidden text-left sm:block">
              <p className="max-w-[140px] truncate text-xs font-semibold text-gray-800">
                {accountName.toLocaleUpperCase()}
              </p>

              <p className="max-w-[140px] truncate text-[10px] text-gray-400">
                {accountRole}
              </p>
            </div>

            <ChevronDown
              size={15}
              className={`hidden text-gray-400 transition-transform sm:block ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-14 z-50 w-64 rounded-xl border border-gray-100 bg-white py-2 shadow-lg">
              {/* Authenticated user information */}
              <div className="border-b border-gray-100 px-4 py-3">
                <div className="flex items-center gap-3">
                  {accountAvatar ? (
                    <img
                      src={accountAvatar}
                      alt={accountName.toLocaleUpperCase()}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-600">
                      {accountInitial}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-gray-800">
                      {accountName.toLocaleUpperCase()}
                    </p>

                    <p className="truncate text-[10px] text-gray-400">
                      {accountEmail || "No email available"}
                    </p>
                  </div>
                </div>

                <p className="mt-2 truncate text-[10px] text-gray-400">
                  Workspace: {selectedStore?.name || "No selected store"}
                </p>
              </div>

              {/* Visit Storefront */}
              {selectedStore?.slug && (
                <a
                  href={`/t/${encodeURIComponent(selectedStore.slug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50"
                >
                  <ExternalLink size={16} />
                  Visit Storefront
                </a>
              )}

              {/* Account Settings */}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/dashboard/settings");
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50"
              >
                <User size={16} />
                Account Settings
              </button>

              <div className="my-1 border-t border-gray-100" />

              {/* Logout */}
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut size={16} />
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Command Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center bg-slate-950/40 px-4 pt-20 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
              <Search size={17} className="text-gray-400" />

              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();

                    setSelectedCommandIndex((i) =>
                      commands.length ? (i + 1) % commands.length : 0
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();

                    setSelectedCommandIndex((i) =>
                      commands.length
                        ? (i - 1 + commands.length) % commands.length
                        : 0
                    );
                  } else if (
                    e.key === "Enter" &&
                    commands[selectedCommandIndex]
                  ) {
                    e.preventDefault();

                    handleSelectCommand(
                      commands[selectedCommandIndex].path
                    );
                  }
                }}
                placeholder="Jump to Products, Orders, Analytics..."
                className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />

              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close search"
              >
                <X size={16} />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {commands.length === 0 ? (
                <p className="py-8 text-center text-xs text-gray-400">
                  No matching dashboard sections.
                </p>
              ) : (
                commands.map((item, index) => {
                  const CmdIcon = item.icon;
                  const active = index === selectedCommandIndex;

                  return (
                    <button
                      key={item.path}
                      type="button"
                      onMouseEnter={() => setSelectedCommandIndex(index)}
                      onClick={() => handleSelectCommand(item.path)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        active
                          ? "bg-orange-50 text-orange-700"
                          : "text-gray-700"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? "bg-orange-100 text-orange-600"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <CmdIcon size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          {item.label}
                        </p>

                        <p className="truncate text-xs text-gray-400">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Logout error */}
      {logoutError && (
        <div className="fixed bottom-5 right-5 z-[100] rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 shadow-lg">
          {logoutError}
        </div>
      )}
    </header>
  );
}

export default DashboardHeader;

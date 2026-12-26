
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Store,
  CreditCard,
  ShieldCheck,
  Search,
  Menu,
  X,
  LogOut,
  RefreshCw,
  ChevronRight,
  Building2,
  CheckCircle2,
  AlertCircle,
  Crown,
  CalendarDays,
  Phone,
  ExternalLink,
  Check,
  Loader2,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type Section = "overview" | "owners" | "stores" | "subscriptions";

type StoreStatus = "active" | "inactive" | "suspended";
type StorePlan = "starter" | "pro";

interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string | null;
}

interface StoreRecord {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  logo: string | null;
  plan: StorePlan;
  status: StoreStatus;
  created_at: string | null;
  owner_name: string | null;
  owner_phone: string | null;
  owner_email: string | null;
  city: string | null;
}

interface OwnerRecord extends Profile {
  stores: StoreRecord[];
}

interface StoreChanges {
  status?: StoreStatus;
  plan?: StorePlan;
}

const navigation = [
  { id: "overview" as Section, label: "Overview", icon: LayoutDashboard },
  { id: "owners" as Section, label: "Store Owners", icon: Users },
  { id: "stores" as Section, label: "All Stores", icon: Store },
  { id: "subscriptions" as Section, label: "Subscriptions", icon: CreditCard },
];

const formatDate = (date: string | null) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    active: "bg-green-50 text-green-700 border-green-200",
    inactive: "bg-gray-100 text-gray-600 border-gray-200",
    suspended: "bg-red-50 text-red-700 border-red-200",
    starter: "bg-gray-100 text-gray-700 border-gray-200",
    pro: "bg-amber-50 text-amber-700 border-amber-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
        styles[status] || styles.inactive
      }`}
    >
      {status}
    </span>
  );
};

function SuperAdminDashboard() {
  const [section, setSection] = useState<Section>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedOwner, setSelectedOwner] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [updatingStoreId, setUpdatingStoreId] = useState<string | null>(null);

  const loadDashboard = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setAuthorized(false);
        setError("Please log in to access the admin dashboard.");
        return;
      }

      setAdminEmail(user.email || "");

      // Verify platform administrator access.
      const { data: adminRecord, error: adminError } = await supabase
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError) {
        throw new Error(
          "Unable to verify admin access. Check your platform_admins RLS policies.",
        );
      }

      if (!adminRecord) {
        setAuthorized(false);
        setError("You do not have permission to access this dashboard.");
        return;
      }

      setAuthorized(true);

      // Fetch profiles and stores only. Staff are not queried.
      const [profilesResult, storesResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, phone, avatar_url, created_at")
          .order("created_at", { ascending: false }),

        supabase
          .from("stores")
          .select(
            "id, owner_id, name, slug, logo, plan, status, created_at, owner_name, owner_phone, owner_email, city",
          )
          .order("created_at", { ascending: false }),
      ]);

      if (profilesResult.error) throw profilesResult.error;
      if (storesResult.error) throw storesResult.error;

      setProfiles((profilesResult.data || []) as Profile[]);
      setStores((storesResult.data || []) as StoreRecord[]);
    } catch (err) {
      console.error("Super Admin Dashboard Error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load dashboard data.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const owners = useMemo<OwnerRecord[]>(() => {
    return profiles
      .filter((profile) =>
        stores.some((store) => store.owner_id === profile.id),
      )
      .map((profile) => ({
        ...profile,
        stores: stores.filter((store) => store.owner_id === profile.id),
      }));
  }, [profiles, stores]);

  const activeStores = stores.filter(
    (store) => store.status === "active",
  ).length;

  const inactiveStores = stores.filter(
    (store) => store.status === "inactive",
  ).length;

  const suspendedStores = stores.filter(
    (store) => store.status === "suspended",
  ).length;

  const starterStores = stores.filter(
    (store) => store.plan === "starter",
  ).length;

  const proStores = stores.filter(
    (store) => store.plan === "pro",
  ).length;

  const filteredOwners = owners.filter((owner) => {
    const query = search.toLowerCase();

    return (
      (owner.full_name || "").toLowerCase().includes(query) ||
      (owner.phone || "").toLowerCase().includes(query) ||
      owner.stores.some((store) =>
        store.name.toLowerCase().includes(query),
      )
    );
  });

  const filteredStores = stores.filter((store) => {
    const query = search.toLowerCase();

    const owner = profiles.find(
      (profile) => profile.id === store.owner_id,
    );

    return (
      store.name.toLowerCase().includes(query) ||
      store.slug.toLowerCase().includes(query) ||
      (owner?.full_name || store.owner_name || "")
        .toLowerCase()
        .includes(query)
    );
  });

  const currentTitle =
    navigation.find((item) => item.id === section)?.label || "Overview";

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  // Update store status or subscription plan through the secure RPC.
  const updateStore = async (
    storeId: string,
    changes: StoreChanges,
  ) => {
    const store = stores.find((item) => item.id === storeId);
    if (!store) return;

    const changeDescription = [
      changes.status ? `status to "${changes.status}"` : "",
      changes.plan ? `plan to "${changes.plan}"` : "",
    ]
      .filter(Boolean)
      .join(" and ");

    const confirmed = window.confirm(
      `Are you sure you want to update "${store.name}" ${changeDescription}?`,
    );

    if (!confirmed) return;

    setUpdatingStoreId(storeId);
    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supabase.rpc(
        "admin_update_store",
        {
          p_store_id: storeId,
          p_status: changes.status ?? null,
          p_plan: changes.plan ?? null,
        },
      );

      if (updateError) throw updateError;

      setSuccess(`${store.name} was successfully updated.`);
      await loadDashboard(true);
    } catch (err) {
      console.error("Store update error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update this store.",
      );
    } finally {
      setUpdatingStoreId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2
            size={38}
            className="animate-spin text-green-800 mx-auto"
          />
          <p className="mt-4 text-sm text-gray-500">
            Loading MineYu Admin...
          </p>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-5">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-md w-full text-center shadow-sm">
          <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto">
            <ShieldCheck className="text-red-600" size={30} />
          </div>

          <h1 className="text-xl font-bold text-gray-900 mt-5">
            Access Restricted
          </h1>

          <p className="text-sm text-gray-500 mt-2">{error}</p>

          <button
            onClick={() => (window.location.href = "/dashboard")}
            className="mt-6 w-full bg-green-900 hover:bg-green-800 text-white rounded-xl py-3 font-semibold"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f6]">
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[260px] bg-[#103d2b] text-white flex flex-col transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="h-20 px-6 flex items-center justify-between border-b border-white/10">
          <div>
            <h1 className="text-2xl font-black tracking-tight">MineYu</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-green-200 mt-0.5">
              Platform Administration
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-2 hover:bg-white/10 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 pt-7 pb-3">
          <p className="text-[10px] font-bold tracking-[0.18em] text-green-200/70 uppercase">
            Main Menu
          </p>
        </div>

        <nav className="px-3 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  setSearch("");
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-white text-[#103d2b] shadow-sm"
                    : "text-green-50/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {active && (
                  <ChevronRight size={16} className="ml-auto" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-4">
          <div className="rounded-xl bg-white/10 border border-white/10 p-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-green-200 text-green-900 flex items-center justify-center">
                <ShieldCheck size={19} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold">Super Admin</p>
                <p className="text-[10px] text-green-100/70 truncate">
                  {adminEmail}
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-green-50/80 hover:bg-red-500/20 hover:text-white transition"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="md:ml-[260px] min-h-screen">
        <header className="h-[76px] bg-white border-b border-gray-200 px-5 md:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="font-bold text-gray-900">{currentTitle}</h2>
              <p className="text-xs text-gray-400 hidden sm:block">
                MineYu Platform Management
              </p>
            </div>
          </div>

          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        <main className="p-5 md:p-8 max-w-[1500px] mx-auto">
          {error && (
            <div className="mb-5 p-4 rounded-xl bg-red-50 text-red-700 border border-red-100 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 p-4 rounded-xl bg-green-50 text-green-700 border border-green-100 text-sm flex items-center gap-2">
              <Check size={17} />
              {success}
              <button
                onClick={() => setSuccess("")}
                className="ml-auto text-green-700"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {section === "overview" && (
            <div className="space-y-7">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Platform Overview
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  Monitor MineYu owners, stores, and subscriptions.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  label="Total Owners"
                  value={owners.length}
                  icon={Users}
                  color="green"
                />
                <StatCard
                  label="Total Stores"
                  value={stores.length}
                  icon={Store}
                  color="blue"
                />
                <StatCard
                  label="Active Stores"
                  value={activeStores}
                  icon={CheckCircle2}
                  color="emerald"
                />
                <StatCard
                  label="Pro Subscriptions"
                  value={proStores}
                  icon={Crown}
                  color="amber"
                />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="font-bold text-gray-900">
                        Recent Store Owners
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        Owners with at least one store
                      </p>
                    </div>

                    <button
                      onClick={() => setSection("owners")}
                      className="text-sm font-semibold text-green-800 hover:underline"
                    >
                      View all
                    </button>
                  </div>

                  {owners.length === 0 ? (
                    <EmptyState message="No store owners found yet." />
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {owners.slice(0, 5).map((owner) => (
                        <div
                          key={owner.id}
                          className="py-3 flex items-center gap-3"
                        >
                          <Avatar
                            name={owner.full_name || "Owner"}
                            image={owner.avatar_url}
                          />

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">
                              {owner.full_name || "Unnamed Owner"}
                            </p>
                            <p className="text-xs text-gray-400">
                              {owner.stores.length}{" "}
                              {owner.stores.length === 1 ? "store" : "stores"}
                            </p>
                          </div>

                          <span className="text-xs text-gray-400">
                            {formatDate(owner.created_at)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 p-5">
                  <h3 className="font-bold text-gray-900">
                    Subscription Breakdown
                  </h3>
                  <p className="text-xs text-gray-400 mt-1 mb-6">
                    Stores by current plan
                  </p>

                  <PlanBar
                    label="Pro"
                    count={proStores}
                    total={stores.length}
                    color="bg-amber-500"
                  />

                  <PlanBar
                    label="Starter"
                    count={starterStores}
                    total={stores.length}
                    color="bg-green-700"
                  />

                  <div className="border-t border-gray-100 mt-6 pt-5 space-y-3">
                    <SummaryRow label="Active" value={activeStores} />
                    <SummaryRow label="Inactive" value={inactiveStores} />
                    <SummaryRow label="Suspended" value={suspendedStores} />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <h3 className="font-bold text-gray-900 mb-4">
                  Recent Stores
                </h3>

                <StoreTable
                  stores={stores.slice(0, 5)}
                  profiles={profiles}
                  onUpdateStore={updateStore}
                  updatingStoreId={updatingStoreId}
                />
              </div>
            </div>
          )}

          {/* OWNERS */}
          {section === "owners" && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Store Owners
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  View every owner and the stores registered under their account.
                </p>
              </div>

              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search owner or store..."
              />

              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex justify-between">
                  <span className="font-semibold text-sm">All Owners</span>
                  <span className="text-xs text-gray-400">
                    {filteredOwners.length} owners
                  </span>
                </div>

                {filteredOwners.length === 0 ? (
                  <EmptyState message="No matching owners found." />
                ) : (
                  <div className="divide-y divide-gray-100">
                    {filteredOwners.map((owner) => (
                      <div key={owner.id}>
                        <button
                          onClick={() =>
                            setSelectedOwner(
                              selectedOwner === owner.id ? null : owner.id,
                            )
                          }
                          className="w-full p-4 flex items-center gap-3 text-left hover:bg-gray-50"
                        >
                          <Avatar
                            name={owner.full_name || "Owner"}
                            image={owner.avatar_url}
                          />

                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-900">
                              {owner.full_name || "Unnamed Owner"}
                            </p>
                            <p className="text-xs text-gray-400">
                              {owner.phone || "No phone number"}
                            </p>
                          </div>

                          <div className="text-right mr-2">
                            <p className="text-sm font-bold text-gray-800">
                              {owner.stores.length}
                            </p>
                            <p className="text-[10px] text-gray-400">STORES</p>
                          </div>

                          <ChevronRight
                            size={18}
                            className={`text-gray-400 transition ${
                              selectedOwner === owner.id ? "rotate-90" : ""
                            }`}
                          />
                        </button>

                        {selectedOwner === owner.id && (
                          <div className="bg-gray-50 px-5 py-4 border-t border-gray-100">
                            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-500 mb-4">
                              <span className="flex items-center gap-1.5">
                                <CalendarDays size={14} />
                                Joined {formatDate(owner.created_at)}
                              </span>

                              {owner.phone && (
                                <span className="flex items-center gap-1.5">
                                  <Phone size={14} />
                                  {owner.phone}
                                </span>
                              )}
                            </div>

                            <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                              Registered Stores
                            </p>

                            <div className="space-y-2">
                              {owner.stores.map((store) => (
                                <div
                                  key={store.id}
                                  className="bg-white border border-gray-200 rounded-xl p-3 flex flex-wrap items-center gap-3"
                                >
                                  {store.logo ? (
                                    <img
                                      src={store.logo}
                                      alt=""
                                      className="w-10 h-10 rounded-lg object-cover"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                                      <Store
                                        size={18}
                                        className="text-green-800"
                                      />
                                    </div>
                                  )}

                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-800">
                                      {store.name}
                                    </p>
                                    <p className="text-xs text-gray-400">
                                      /t/{store.slug}
                                    </p>
                                  </div>

                                  <StatusBadge status={store.plan} />
                                  <StatusBadge status={store.status} />

                                  <a
                                    href={`/t/${store.slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-green-800 font-semibold hover:underline"
                                  >
                                    View Store
                                  </a>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ALL STORES */}
          {section === "stores" && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  All Stores
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  Monitor and manage every store registered on MineYu.
                </p>
              </div>

              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search store or owner..."
              />

              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex justify-between">
                  <span className="font-semibold text-sm">Store Directory</span>
                  <span className="text-xs text-gray-400">
                    {filteredStores.length} stores
                  </span>
                </div>

                <StoreTable
                  stores={filteredStores}
                  profiles={profiles}
                  onUpdateStore={updateStore}
                  updatingStoreId={updatingStoreId}
                />
              </div>
            </div>
          )}

          {/* SUBSCRIPTIONS */}
          {section === "subscriptions" && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Subscriptions
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  Review and manage each store's current MineYu plan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard
                  label="Starter Stores"
                  value={starterStores}
                  icon={Building2}
                  color="green"
                />

                <StatCard
                  label="Pro Stores"
                  value={proStores}
                  icon={Crown}
                  color="amber"
                />
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-100">
                  <h3 className="font-semibold text-sm">
                    Subscription Directory
                  </h3>
                </div>

                <StoreTable
                  stores={stores}
                  profiles={profiles}
                  showPlan
                  onUpdateStore={updateStore}
                  updatingStoreId={updatingStoreId}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* REUSABLE COMPONENTS */

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  icon: any;
  color: string;
}) {
  const colors: Record<string, string> = {
    green: "bg-green-50 text-green-800",
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{label}</p>
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <p className="text-3xl font-black text-gray-900 mt-4">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function Avatar({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  return image ? (
    <img
      src={image}
      alt={name}
      className="w-10 h-10 rounded-full object-cover bg-gray-100"
    />
  ) : (
    <div className="w-10 h-10 rounded-full bg-green-100 text-green-800 flex items-center justify-center font-bold text-sm">
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative max-w-md">
      <Search
        size={18}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
      />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-800/10 focus:border-green-800"
      />
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-12 text-center">
      <AlertCircle size={28} className="mx-auto text-gray-300" />
      <p className="text-sm text-gray-400 mt-3">{message}</p>
    </div>
  );
}

function PlanBar({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const percentage = total > 0 ? (count / total) * 100 : 0;

  return (
    <div className="mb-5">
      <div className="flex justify-between text-sm mb-2">
        <span className="text-gray-600">{label}</span>
        <span className="font-bold text-gray-900">{count}</span>
      </div>

      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="font-semibold text-gray-800">{value}</span>
    </div>
  );
}

function StoreTable({
  stores,
  profiles,
  showPlan = false,
  onUpdateStore,
  updatingStoreId,
}: {
  stores: StoreRecord[];
  profiles: Profile[];
  showPlan?: boolean;
  onUpdateStore: (storeId: string, changes: StoreChanges) => Promise<void>;
  updatingStoreId: string | null;
}) {
  if (stores.length === 0) {
    return <EmptyState message="No stores found." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50 text-[11px] uppercase tracking-wider text-gray-400">
            <th className="px-5 py-3 font-semibold">Store</th>
            <th className="px-5 py-3 font-semibold">Owner</th>
            <th className="px-5 py-3 font-semibold">Status</th>

            {showPlan && (
              <th className="px-5 py-3 font-semibold">Plan</th>
            )}

            <th className="px-5 py-3 font-semibold">Created</th>
            <th className="px-5 py-3 font-semibold">Link</th>
            <th className="px-5 py-3 font-semibold">Manage</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {stores.map((store) => {
            const owner = profiles.find(
              (profile) => profile.id === store.owner_id,
            );

            const updating = updatingStoreId === store.id;

            return (
              <tr key={store.id} className="hover:bg-gray-50/70">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3 min-w-[180px]">
                    {store.logo ? (
                      <img
                        src={store.logo}
                        alt=""
                        className="w-9 h-9 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center">
                        <Store size={17} className="text-green-800" />
                      </div>
                    )}

                    <div>
                      <p className="font-semibold text-sm text-gray-800">
                        {store.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        {store.city || store.slug}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-5 py-4 min-w-[150px]">
                  <p className="text-sm font-medium text-gray-700">
                    {owner?.full_name || store.owner_name || "Unknown"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {owner?.phone || store.owner_phone || "—"}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <StatusBadge status={store.status} />
                </td>

                {showPlan && (
                  <td className="px-5 py-4">
                    <StatusBadge status={store.plan} />
                  </td>
                )}

                <td className="px-5 py-4 text-xs text-gray-500 whitespace-nowrap">
                  {formatDate(store.created_at)}
                </td>

                <td className="px-5 py-4">
                  <a
                    href={`/t/${store.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-green-800 hover:underline"
                  >
                    View <ExternalLink size={12} />
                  </a>
                </td>

                {/* STORE MANAGEMENT CONTROLS */}
                <td className="px-5 py-4">
                  <div className="flex flex-col gap-2 min-w-[140px]">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                      Store status
                    </label>

                    <select
                      value={store.status}
                      disabled={updating}
                      onChange={(event) =>
                        onUpdateStore(store.id, {
                          status: event.target.value as StoreStatus,
                        })
                      }
                      className="border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white outline-none focus:border-green-700 disabled:opacity-50"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="suspended">Suspended</option>
                    </select>

                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold mt-1">
                      Subscription plan
                    </label>

                    <select
                      value={store.plan}
                      disabled={updating}
                      onChange={(event) =>
                        onUpdateStore(store.id, {
                          plan: event.target.value as StorePlan,
                        })
                      }
                      className="border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white outline-none focus:border-green-700 disabled:opacity-50"
                    >
                      <option value="starter">Starter</option>
                      <option value="pro">Pro</option>
                    </select>

                    {updating && (
                      <span className="text-xs text-green-700 flex items-center gap-1">
                        <Loader2 size={12} className="animate-spin" />
                        Updating...
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default SuperAdminDashboard;

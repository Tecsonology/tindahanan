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
  Flag,
  Clock,
  Eye,
  Save,
  Filter,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type Section =
  | "overview"
  | "owners"
  | "stores"
  | "subscriptions"
  | "reports";

type StoreStatus = "active" | "inactive" | "suspended";
type StorePlan = "free" | "starter" | "pro";
type SubscriptionStatus = "active" | "cancelled" | "expired";
type ReportStatus = "pending" | "reviewing" | "resolved" | "dismissed";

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

interface ProductRecord {
  id: string;
  store_id: string;
  name: string;
}

interface OwnerRecord extends Profile {
  stores: StoreRecord[];
}

interface AccountSubscriptionRecord {
  id: string;
  owner_id: string;
  plan: StorePlan;
  status: SubscriptionStatus;
  price: number;
  billing_cycle: "monthly" | "yearly" | null;
  started_at: string | null;
  expires_at: string | null;
}

interface SubscriptionChangeRequestRecord {
  id: string;
  owner_id: string;
  current_plan: StorePlan;
  requested_plan: StorePlan;
  billing_cycle: "monthly" | "yearly";
  request_message: string | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  admin_response: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface ReportRecord {
  id: string;
  target_type: "store" | "product";
  store_id: string;
  product_id: string | null;
  reporter_id: string | null;
  reporter_email: string | null;
  reason: string;
  description: string;
  evidence_url: string | null;
  status: ReportStatus;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

const navigation = [
  { id: "overview" as Section, label: "Overview", icon: LayoutDashboard },
  { id: "owners" as Section, label: "Store Owners", icon: Users },
  { id: "stores" as Section, label: "All Stores", icon: Store },
  { id: "subscriptions" as Section, label: "Subscriptions", icon: CreditCard },
  { id: "reports" as Section, label: "Reports", icon: Flag },
];

const PLAN_LIMITS: Record<StorePlan, number> = {
  free: 1,
  starter: 3,
  pro: 10,
};

const formatDate = (date: string | null) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatDateTime = (date: string | null) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(price || 0);

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    active: "bg-green-50 text-green-700 border-green-200",
    inactive: "bg-gray-100 text-gray-600 border-gray-200",
    suspended: "bg-red-50 text-red-700 border-red-200",

    free: "bg-blue-50 text-blue-700 border-blue-200",
    starter: "bg-gray-100 text-gray-700 border-gray-200",
    pro: "bg-amber-50 text-amber-700 border-amber-200",

    pending: "bg-amber-50 text-amber-700 border-amber-200",
    reviewing: "bg-blue-50 text-blue-700 border-blue-200",
    resolved: "bg-green-50 text-green-700 border-green-200",
    dismissed: "bg-gray-100 text-gray-600 border-gray-200",

    cancelled: "bg-orange-50 text-orange-700 border-orange-200",
    approved: "bg-green-50 text-green-700 border-green-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    expired: "bg-red-50 text-red-700 border-red-200",
    missing: "bg-gray-100 text-gray-500 border-gray-200",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
        styles[status] || styles.inactive
      }`}
    >
      {status.replace(/_/g, " ")}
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
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [accountSubscriptions, setAccountSubscriptions] = useState<
    AccountSubscriptionRecord[]
  >([]);

  const [subscriptionRequests, setSubscriptionRequests] = useState<
    SubscriptionChangeRequestRecord[]
  >([]);
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(
    null
  );
  const [requestResponses, setRequestResponses] = useState<
    Record<string, string>
  >({});

  const [search, setSearch] = useState("");
  const [reportFilter, setReportFilter] = useState<"all" | ReportStatus>("all");
  const [selectedOwner, setSelectedOwner] = useState<string | null>(null);

  const [adminEmail, setAdminEmail] = useState("");
  const [adminId, setAdminId] = useState<string | null>(null);

  const [updatingStoreId, setUpdatingStoreId] = useState<string | null>(null);
  const [updatingAccountId, setUpdatingAccountId] = useState<string | null>(
    null
  );
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null);

  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});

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
      setAdminId(user.id);

      const { data: adminRecord, error: adminError } = await supabase
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError) {
        throw new Error(
          "Unable to verify admin access. Check your platform_admins RLS policies."
        );
      }

      if (!adminRecord) {
        setAuthorized(false);
        setError("You do not have permission to access this dashboard.");
        return;
      }

      setAuthorized(true);

      const [
        profilesResult,
        storesResult,
        subscriptionsResult,
        subscriptionRequestsResult,
        reportsResult,
        productsResult,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, phone, avatar_url, created_at")
          .order("created_at", { ascending: false }),

        supabase
          .from("stores")
          .select(
            "id, owner_id, name, slug, logo, plan, status, created_at, owner_name, owner_phone, owner_email, city"
          )
          .order("created_at", { ascending: false }),

        supabase
          .from("account_subscriptions")
          .select(
            "id, owner_id, plan, status, price, billing_cycle, started_at, expires_at"
          ),

        supabase
          .from("subscription_change_requests")
          .select(
            "id, owner_id, current_plan, requested_plan, billing_cycle, request_message, status, admin_response, reviewed_by, reviewed_at, created_at"
          )
          .order("created_at", { ascending: false }),

        supabase
          .from("reports")
          .select(
            "id, target_type, store_id, product_id, reporter_id, reporter_email, reason, description, evidence_url, status, admin_notes, reviewed_by, reviewed_at, created_at, updated_at"
          )
          .order("created_at", { ascending: false }),

        supabase.from("products").select("id, store_id, name"),
      ]);

      if (profilesResult.error) throw profilesResult.error;
      if (storesResult.error) throw storesResult.error;
      if (subscriptionsResult.error) throw subscriptionsResult.error;
      if (subscriptionRequestsResult.error)
        throw subscriptionRequestsResult.error;
      if (reportsResult.error) throw reportsResult.error;
      if (productsResult.error) throw productsResult.error;

      setProfiles((profilesResult.data || []) as Profile[]);
      setStores((storesResult.data || []) as StoreRecord[]);
      setAccountSubscriptions(
        (subscriptionsResult.data || []) as AccountSubscriptionRecord[]
      );
      const loadedRequests = (subscriptionRequestsResult.data ||
        []) as SubscriptionChangeRequestRecord[];
      setSubscriptionRequests(loadedRequests);
      setRequestResponses((previous) => {
        const next = { ...previous };
        loadedRequests.forEach((request) => {
          if (!(request.id in next)) {
            next[request.id] = request.admin_response || "";
          }
        });
        return next;
      });
      setProducts((productsResult.data || []) as ProductRecord[]);

      const loadedReports = (reportsResult.data || []) as ReportRecord[];
      setReports(loadedReports);

      setReportNotes((previous) => {
        const next = { ...previous };

        loadedReports.forEach((report) => {
          if (!(report.id in next)) {
            next[report.id] = report.admin_notes || "";
          }
        });

        return next;
      });
    } catch (err) {
      console.error("Super Admin Dashboard Error:", err);

      setError(
        err instanceof Error ? err.message : "Failed to load dashboard data."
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
        stores.some((store) => store.owner_id === profile.id)
      )
      .map((profile) => ({
        ...profile,
        stores: stores.filter((store) => store.owner_id === profile.id),
      }));
  }, [profiles, stores]);

  const getOwnerSubscription = (ownerId: string) =>
    accountSubscriptions.find((subscription) => subscription.owner_id === ownerId);

  const getOwnerPlan = (ownerId: string): StorePlan =>
    getOwnerSubscription(ownerId)?.plan || "free";

  const activeStores = stores.filter(
    (store) => store.status === "active"
  ).length;



  // ACCOUNT-LEVEL SUBSCRIPTION COUNTS
  const freeAccounts = accountSubscriptions.filter(
    (subscription) => subscription.plan === "free"
  ).length;

  const starterAccounts = accountSubscriptions.filter(
    (subscription) => subscription.plan === "starter"
  ).length;

  const proAccounts = accountSubscriptions.filter(
    (subscription) => subscription.plan === "pro"
  ).length;

  const activeSubscriptions = accountSubscriptions.filter(
    (subscription) => subscription.status === "active"
  ).length;

  const cancelledSubscriptions = accountSubscriptions.filter(
    (subscription) => subscription.status === "cancelled"
  ).length;

  const expiredSubscriptions = accountSubscriptions.filter(
    (subscription) => subscription.status === "expired"
  ).length;

  const pendingReports = reports.filter(
    (report) => report.status === "pending"
  ).length;

  const pendingSubscriptionRequests = subscriptionRequests.filter(
    (request) => request.status === "pending"
  ).length;

  const reviewingReports = reports.filter(
    (report) => report.status === "reviewing"
  ).length;

  const resolvedReports = reports.filter(
    (report) => report.status === "resolved"
  ).length;

  const dismissedReports = reports.filter(
    (report) => report.status === "dismissed"
  ).length;

  const filteredOwners = owners.filter((owner) => {
    const query = search.toLowerCase();

    return (
      (owner.full_name || "").toLowerCase().includes(query) ||
      (owner.phone || "").toLowerCase().includes(query) ||
      owner.stores.some((store) =>
        store.name.toLowerCase().includes(query)
      )
    );
  });

  const filteredStores = stores.filter((store) => {
    const query = search.toLowerCase();

    const owner = profiles.find(
      (profile) => profile.id === store.owner_id
    );

    return (
      store.name.toLowerCase().includes(query) ||
      store.slug.toLowerCase().includes(query) ||
      (owner?.full_name || store.owner_name || "")
        .toLowerCase()
        .includes(query)
    );
  });

  const filteredReports = reports.filter((report) => {
    const query = search.toLowerCase();

    const matchesFilter =
      reportFilter === "all" || report.status === reportFilter;

    const store = stores.find((item) => item.id === report.store_id);

    const product = report.product_id
      ? products.find((item) => item.id === report.product_id)
      : undefined;

    const searchable = [
      report.target_type,
      report.reason,
      report.description,
      report.reporter_email || "",
      report.status,
      store?.name || "",
      product?.name || "",
      report.product_id || "",
    ]
      .join(" ")
      .toLowerCase();

    return matchesFilter && searchable.includes(query);
  });

  const currentTitle =
    navigation.find((item) => item.id === section)?.label || "Overview";

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  // STORE STATUS ONLY. Account plans are managed separately.
  const updateStore = async (
    storeId: string,
    newStatus: StoreStatus
  ) => {
    const store = stores.find((item) => item.id === storeId);
    if (!store) return;

    const confirmed = window.confirm(
      `Are you sure you want to update "${store.name}" status to "${newStatus}"?`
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
          p_status: newStatus,
          // Keep the existing RPC signature, but never change the legacy store plan.
          p_plan: null,
        }
      );

      if (updateError) throw updateError;

      setSuccess(`${store.name} status was successfully updated.`);
      await loadDashboard(true);
    } catch (err) {
      console.error("Store update error:", err);

      setError(
        err instanceof Error ? err.message : "Unable to update this store."
      );
    } finally {
      setUpdatingStoreId(null);
    }
  };

  // ACCOUNT-LEVEL PLAN UPDATE
  const updateAccountPlan = async (
    ownerId: string,
    newPlan: StorePlan
  ) => {
    const owner = profiles.find((profile) => profile.id === ownerId);
    const ownerName = owner?.full_name || "this account";

    const existingSubscription = getOwnerSubscription(ownerId);
    const oldPlan = existingSubscription?.plan || "missing";

    const confirmed = window.confirm(
      `Change ${ownerName}'s account plan from "${oldPlan}" to "${newPlan}"?\n\n` +
        `Store allowance: ${PLAN_LIMITS[newPlan]} ${
          PLAN_LIMITS[newPlan] === 1 ? "store" : "stores"
        }.`
    );

    if (!confirmed) return;

    setUpdatingAccountId(ownerId);
    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supabase.rpc(
        "admin_update_account_plan",
        {
          p_owner_id: ownerId,
          p_plan: newPlan,
        }
      );

      if (updateError) throw updateError;

      setSuccess(
        `${ownerName}'s account plan was successfully changed to ${newPlan}.`
      );

      await loadDashboard(true);
    } catch (err) {
      console.error("Account plan update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update this account's plan."
      );
    } finally {
      setUpdatingAccountId(null);
    }
  };

  const reviewSubscriptionRequest = async (
    request: SubscriptionChangeRequestRecord,
    decision: "approved" | "rejected"
  ) => {
    if (updatingRequestId) return;

    const owner = profiles.find((profile) => profile.id === request.owner_id);
    const ownerName = owner?.full_name || "this account";
    const response = (requestResponses[request.id] || "").trim();

    const confirmed = window.confirm(
      decision === "approved"
        ? `Approve ${ownerName}'s request to change from ${request.current_plan} to ${request.requested_plan}? The account plan will be updated.`
        : `Reject ${ownerName}'s request to change from ${request.current_plan} to ${request.requested_plan}?`
    );

    if (!confirmed) return;

    setUpdatingRequestId(request.id);
    setError("");
    setSuccess("");

    try {
      const { error } = await supabase.rpc(
  "admin_review_subscription_request",
  {
    p_request_id: request.id,
    p_decision: decision,
    p_response: response || null,
  }
);

if (error) throw error;

      setSuccess(
        decision === "approved"
          ? `${ownerName}'s subscription request was approved and the account plan was updated to ${request.requested_plan}.`
          : `${ownerName}'s subscription request was rejected.`
      );

      await loadDashboard(true);
    } catch (err) {
      console.error("Subscription request review error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to review this subscription request."
      );
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const updateReport = async (
    report: ReportRecord,
    status: ReportStatus
  ) => {
    if (!adminId) {
      setError("Unable to identify the current administrator.");
      return;
    }

    const actionLabels: Record<ReportStatus, string> = {
      pending: "return to Pending",
      reviewing: "mark as Reviewing",
      resolved: "mark as Resolved",
      dismissed: "dismiss",
    };

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabels[status]} this report?`
    );

    if (!confirmed) return;

    setUpdatingReportId(report.id);
    setError("");
    setSuccess("");

    try {
      const reviewedAt = new Date().toISOString();
      const notes = (reportNotes[report.id] || "").trim() || null;

      const { error: updateError } = await supabase
        .from("reports")
        .update({
          status,
          admin_notes: notes,
          reviewed_by: adminId,
          reviewed_at: reviewedAt,
        })
        .eq("id", report.id);

      if (updateError) throw updateError;

      setReports((previous) =>
        previous.map((item) =>
          item.id === report.id
            ? {
                ...item,
                status,
                admin_notes: notes,
                reviewed_by: adminId,
                reviewed_at: reviewedAt,
              }
            : item
        )
      );

      setSuccess(`Report successfully updated to ${status}.`);
    } catch (err) {
      console.error("Report update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update this report."
      );
    } finally {
      setUpdatingReportId(null);
    }
  };

  const saveReportNotes = async (report: ReportRecord) => {
    if (!adminId) return;

    setUpdatingReportId(report.id);
    setError("");
    setSuccess("");

    try {
      const reviewedAt = new Date().toISOString();
      const notes = (reportNotes[report.id] || "").trim() || null;

      const { error: updateError } = await supabase
        .from("reports")
        .update({
          admin_notes: notes,
          reviewed_by: adminId,
          reviewed_at: reviewedAt,
        })
        .eq("id", report.id);

      if (updateError) throw updateError;

      setReports((previous) =>
        previous.map((item) =>
          item.id === report.id
            ? {
                ...item,
                admin_notes: notes,
                reviewed_by: adminId,
                reviewed_at: reviewedAt,
              }
            : item
        )
      );

      setSuccess("Admin notes saved successfully.");
    } catch (err) {
      console.error("Report notes error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save admin notes."
      );
    } finally {
      setUpdatingReportId(null);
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
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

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
                  setReportFilter("all");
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

                {item.id === "reports" && pendingReports > 0 && (
                  <span className="ml-auto min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {pendingReports > 99 ? "99+" : pendingReports}
                  </span>
                )}

                {item.id === "subscriptions" &&
                  pendingSubscriptionRequests > 0 && (
                    <span className="ml-auto min-w-5 h-5 px-1 rounded-full bg-amber-400 text-amber-950 text-[10px] font-bold flex items-center justify-center">
                      {pendingSubscriptionRequests > 99
                        ? "99+"
                        : pendingSubscriptionRequests}
                    </span>
                  )}

                {active && <ChevronRight size={16} className="ml-auto" />}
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
                  Monitor MineYu owners, stores, subscriptions, and reports.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard label="Total Owners" value={owners.length} icon={Users} color="green" />
                <StatCard label="Total Stores" value={stores.length} icon={Store} color="blue" />
                <StatCard label="Active Stores" value={activeStores} icon={CheckCircle2} color="emerald" />
                <StatCard label="Pending Reports" value={pendingReports} icon={Flag} color="amber" />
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
                    Account Subscription Breakdown
                  </h3>
                  <p className="text-xs text-gray-400 mt-1 mb-6">
                    Owners by account plan
                  </p>

                  <PlanBar
                    label="Pro"
                    count={proAccounts}
                    total={accountSubscriptions.length}
                    color="bg-amber-500"
                  />
                  <PlanBar
                    label="Starter"
                    count={starterAccounts}
                    total={accountSubscriptions.length}
                    color="bg-green-700"
                  />
                  <PlanBar
                    label="Free"
                    count={freeAccounts}
                    total={accountSubscriptions.length}
                    color="bg-blue-500"
                  />

                  <div className="border-t border-gray-100 mt-6 pt-5 space-y-3">
                    <SummaryRow label="Active subscriptions" value={activeSubscriptions} />
                    <SummaryRow label="Cancelled subscriptions" value={cancelledSubscriptions} />
                    <SummaryRow label="Expired subscriptions" value={expiredSubscriptions} />
                    <SummaryRow
                      label="Missing subscription records"
                      value={Math.max(owners.length - accountSubscriptions.length, 0)}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-900">Recent Stores</h3>
                  <button
                    onClick={() => setSection("stores")}
                    className="text-sm font-semibold text-green-800 hover:underline"
                  >
                    View all
                  </button>
                </div>

                <StoreTable
                  stores={stores.slice(0, 5)}
                  profiles={profiles}
                  onUpdateStore={updateStore}
                  updatingStoreId={updatingStoreId}
                />
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900">
                      Report Overview
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      Customer-submitted reports
                    </p>
                  </div>

                  <button
                    onClick={() => setSection("reports")}
                    className="text-sm font-semibold text-green-800 hover:underline"
                  >
                    Manage reports
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <ReportCount label="Pending" value={pendingReports} />
                  <ReportCount label="Reviewing" value={reviewingReports} />
                  <ReportCount label="Resolved" value={resolvedReports} />
                  <ReportCount label="Dismissed" value={dismissedReports} />
                </div>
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
                    {filteredOwners.map((owner) => {
                      const subscription = getOwnerSubscription(owner.id);
                      const accountPlan = getOwnerPlan(owner.id);

                      return (
                        <div key={owner.id}>
                          <button
                            onClick={() =>
                              setSelectedOwner(
                                selectedOwner === owner.id ? null : owner.id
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

                            <div className="hidden sm:block">
                              <StatusBadge status={accountPlan} />
                            </div>

                            <div className="text-right mr-2">
                              <p className="text-sm font-bold text-gray-800">
                                {owner.stores.length}
                              </p>
                              <p className="text-[10px] text-gray-400">
                                STORES
                              </p>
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

                              <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                                      Account Subscription
                                    </p>
                                    <div className="flex items-center gap-2 mt-2">
                                      <StatusBadge status={accountPlan} />
                                      <StatusBadge
                                        status={
                                          subscription?.status || "missing"
                                        }
                                      />
                                    </div>
                                  </div>

                                  <div className="text-right">
                                    <p className="text-xs text-gray-400">
                                      Store allowance
                                    </p>
                                    <p className="text-sm font-bold text-gray-800">
                                      {owner.stores.length} /{" "}
                                      {PLAN_LIMITS[accountPlan]} stores
                                    </p>
                                  </div>
                                </div>

                                <p className="text-xs text-gray-500 mt-3">
                                  Manage the account plan in the Subscriptions
                                  section.
                                </p>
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
                      );
                    })}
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
                  Store status is managed individually; account plans are
                  managed under Subscriptions.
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
                  Account Subscriptions
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  Manage each owner's MineYu account plan. A plan applies to
                  all stores owned by that account.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  label="Free Accounts"
                  value={freeAccounts}
                  icon={Store}
                  color="blue"
                />
                <StatCard
                  label="Starter Accounts"
                  value={starterAccounts}
                  icon={Building2}
                  color="green"
                />
                <StatCard
                  label="Pro Accounts"
                  value={proAccounts}
                  icon={Crown}
                  color="amber"
                />
                <StatCard
                  label="Active Subscriptions"
                  value={activeSubscriptions}
                  icon={CheckCircle2}
                  color="emerald"
                />
              </div>

              {/* SUBSCRIPTION CHANGE REQUEST REVIEW */}
              <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-gray-900">
                        Subscription Change Requests
                      </h3>
                      {pendingSubscriptionRequests > 0 && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                          {pendingSubscriptionRequests} pending
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-gray-400">
                      Review merchant plan requests. Approval updates the account plan through the protected admin RPC.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadDashboard(true)}
                    disabled={refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={14}
                      className={refreshing ? "animate-spin" : ""}
                    />
                    Refresh requests
                  </button>
                </div>

                {subscriptionRequests.length === 0 ? (
                  <EmptyState message="No subscription change requests have been submitted." />
                ) : (
                  <div className="divide-y divide-gray-100">
                    {subscriptionRequests.map((request) => {
                      const owner = profiles.find(
                        (profile) => profile.id === request.owner_id
                      );
                      const ownerStores = stores.filter(
                        (store) => store.owner_id === request.owner_id
                      );
                      const updating = updatingRequestId === request.id;
                      const isPending = request.status === "pending";

                      return (
                        <article key={request.id} className="p-5">
                          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-sm font-bold text-gray-900">
                                  {owner?.full_name || "Unknown account owner"}
                                </h4>
                                <StatusBadge status={request.status} />
                              </div>
                              <p className="mt-1 text-xs text-gray-500">
                                {owner?.phone || "No phone number"} · {ownerStores.length}{" "}
                                {ownerStores.length === 1 ? "store" : "stores"}
                              </p>
                              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                                <StatusBadge status={request.current_plan} />
                                <span className="text-gray-400">→</span>
                                <StatusBadge status={request.requested_plan} />
                                <span className="text-xs text-gray-500">
                                  {request.billing_cycle} billing
                                </span>
                              </div>
                              <p className="mt-2 text-[11px] text-gray-400">
                                Submitted {formatDateTime(request.created_at)}
                                {request.reviewed_at
                                  ? ` · Reviewed ${formatDateTime(request.reviewed_at)}`
                                  : ""}
                              </p>
                              {request.request_message && (
                                <div className="mt-3 rounded-xl bg-gray-50 p-3">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                    Merchant message
                                  </p>
                                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-gray-700">
                                    {request.request_message}
                                  </p>
                                </div>
                              )}
                              {request.admin_response && !isPending && (
                                <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                                    Administrator response
                                  </p>
                                  <p className="mt-1 whitespace-pre-wrap text-xs text-blue-900">
                                    {request.admin_response}
                                  </p>
                                </div>
                              )}
                            </div>

                            {isPending && (
                              <div className="w-full shrink-0 space-y-3 xl:max-w-sm">
                                <div>
                                  <label
                                    htmlFor={`request-response-${request.id}`}
                                    className="mb-1.5 block text-xs font-semibold text-gray-600"
                                  >
                                    Response to merchant (optional)
                                  </label>
                                  <textarea
                                    id={`request-response-${request.id}`}
                                    rows={3}
                                    maxLength={1000}
                                    value={requestResponses[request.id] || ""}
                                    onChange={(event) =>
                                      setRequestResponses((previous) => ({
                                        ...previous,
                                        [request.id]: event.target.value,
                                      }))
                                    }
                                    disabled={updating}
                                    placeholder="Add an explanation or instructions..."
                                    className="w-full resize-y rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-green-700 disabled:bg-gray-50"
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() =>
                                      void reviewSubscriptionRequest(
                                        request,
                                        "rejected"
                                      )
                                    }
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                                  >
                                    {updating ? (
                                      <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                      <X size={14} />
                                    )}
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() =>
                                      void reviewSubscriptionRequest(
                                        request,
                                        "approved"
                                      )
                                    }
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-50"
                                  >
                                    {updating ? (
                                      <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                      <Check size={14} />
                                    )}
                                    Approve
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <ReportCount
                  label="Cancelled subscriptions"
                  value={cancelledSubscriptions}
                />
                <ReportCount
                  label="Expired subscriptions"
                  value={expiredSubscriptions}
                />
                <ReportCount
                  label="Owners without subscription records"
                  value={Math.max(
                    owners.length - accountSubscriptions.length,
                    0
                  )}
                />
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-100">
                  <h3 className="font-semibold text-sm">
                    Account Subscription Directory
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Change the account plan to update the owner's store limit.
                  </p>
                </div>

                <AccountSubscriptionTable
                  owners={owners}
                  subscriptions={accountSubscriptions}
                  updatingAccountId={updatingAccountId}
                  onUpdatePlan={updateAccountPlan}
                />
              </div>
            </div>
          )}

          {/* REPORTS */}
          {section === "reports" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Customer Reports
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                  Review reports submitted against MineYu stores and products.
                </p>
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                <ReportCount label="Pending" value={pendingReports} />
                <ReportCount label="Reviewing" value={reviewingReports} />
                <ReportCount label="Resolved" value={resolvedReports} />
                <ReportCount label="Dismissed" value={dismissedReports} />
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1">
                  <SearchBox
                    value={search}
                    onChange={setSearch}
                    placeholder="Search store, product, reason, email, or description..."
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />

                  <select
                    value={reportFilter}
                    onChange={(event) =>
                      setReportFilter(
                        event.target.value as "all" | ReportStatus
                      )
                    }
                    className="w-full md:w-48 pl-9 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-green-800"
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="resolved">Resolved</option>
                    <option value="dismissed">Dismissed</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Showing{" "}
                  <strong className="text-gray-800">
                    {filteredReports.length}
                  </strong>{" "}
                  reports
                </p>

                <button
                  onClick={() => {
                    setSearch("");
                    setReportFilter("all");
                  }}
                  className="text-xs font-semibold text-green-800 hover:underline"
                >
                  Reset filters
                </button>
              </div>

              {filteredReports.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200">
                  <EmptyState
                    message={
                      reports.length === 0
                        ? "No customer reports have been submitted yet."
                        : "No reports match your filters."
                    }
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReports.map((report) => {
                    const store = stores.find(
                      (item) => item.id === report.store_id
                    );

                    const product = report.product_id
                      ? products.find(
                          (item) => item.id === report.product_id
                        )
                      : undefined;

                    const updating = updatingReportId === report.id;

                    return (
                      <div
                        key={report.id}
                        className="bg-white border border-gray-200 rounded-2xl overflow-hidden"
                      >
                        <div className="p-5">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-11 h-11 shrink-0 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                                <Flag size={20} />
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-bold text-gray-900 capitalize">
                                    {report.target_type} report
                                  </h3>
                                  <StatusBadge status={report.status} />
                                </div>

                                <p className="text-sm text-gray-500 mt-1">
                                  {report.reason.replace(/_/g, " ")}
                                </p>

                                <p className="text-xs text-gray-400 mt-1">
                                  Submitted {formatDateTime(report.created_at)}
                                </p>
                              </div>
                            </div>

                            <span className="text-[10px] text-gray-400 font-mono">
                              ID: {report.id.slice(0, 8)}
                            </span>
                          </div>

                          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="rounded-xl bg-gray-50 p-3">
                              <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400">
                                Reported Store
                              </p>

                              <p className="text-sm font-semibold text-gray-800 mt-1">
                                {store?.name || "Store information unavailable"}
                              </p>

                              {store && (
                                <a
                                  href={`/t/${store.slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-green-800 font-semibold mt-2 hover:underline"
                                >
                                  View store <ExternalLink size={12} />
                                </a>
                              )}

                              <p className="text-[10px] text-gray-400 mt-1 font-mono break-all">
                                {report.store_id}
                              </p>
                            </div>

                            <div className="rounded-xl bg-gray-50 p-3">
                              <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400">
                                Reported Target
                              </p>

                              {report.target_type === "product" ? (
                                <>
                                  <p className="text-sm font-semibold text-gray-800 mt-1">
                                    {product?.name ||
                                      "Product information unavailable"}
                                  </p>

                                  <p className="text-xs text-gray-500 mt-1">
                                    Product
                                  </p>

                                  <p className="text-[10px] text-gray-400 mt-2 font-mono break-all">
                                    {report.product_id ||
                                      "Product ID unavailable"}
                                  </p>
                                </>
                              ) : (
                                <>
                                  <p className="text-sm font-semibold text-gray-800 mt-1">
                                    Entire store
                                  </p>

                                  <p className="text-xs text-gray-500 mt-1">
                                    Store report
                                  </p>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="mt-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                              Customer's Description
                            </p>

                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">
                                {report.description}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                Reporter Email
                              </p>
                              <p className="text-sm text-gray-700 mt-1 break-all">
                                {report.reporter_email || "Not provided"}
                              </p>
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                Reporter Account
                              </p>
                              <p className="text-xs text-gray-500 mt-1 font-mono break-all">
                                {report.reporter_id || "Anonymous"}
                              </p>
                            </div>
                          </div>

                          {report.evidence_url && (
                            <div className="mt-4">
                              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                                Evidence
                              </p>

                              <p className="text-xs text-gray-500">
                                Evidence is attached to this report. Private
                                evidence access is not enabled in this dashboard
                                yet.
                              </p>
                            </div>
                          )}

                          <div className="mt-5 border-t border-gray-100 pt-5">
                            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">
                              Internal Admin Notes
                            </label>

                            <textarea
                              value={
                                reportNotes[report.id] ??
                                report.admin_notes ??
                                ""
                              }
                              onChange={(event) =>
                                setReportNotes((previous) => ({
                                  ...previous,
                                  [report.id]: event.target.value,
                                }))
                              }
                              rows={3}
                              maxLength={3000}
                              placeholder="Write internal moderation notes..."
                              className="mt-2 w-full resize-y rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-green-700"
                            />

                            <div className="flex justify-end mt-2">
                              <button
                                type="button"
                                onClick={() => saveReportNotes(report)}
                                disabled={updating}
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                              >
                                {updating ? (
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Save size={14} />
                                )}
                                Save Notes
                              </button>
                            </div>
                          </div>

                          <div className="mt-5 border-t border-gray-100 pt-5">
                            <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                              Moderation Actions
                            </p>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateReport(report, "reviewing")
                                }
                                disabled={
                                  updating || report.status === "reviewing"
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-100 px-3 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
                              >
                                <Eye size={14} />
                                Mark Reviewing
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateReport(report, "resolved")
                                }
                                disabled={
                                  updating || report.status === "resolved"
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-green-50 border border-green-100 px-3 py-2.5 text-xs font-semibold text-green-700 hover:bg-green-100 disabled:opacity-40"
                              >
                                <CheckCircle2 size={14} />
                                Resolve
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateReport(report, "dismissed")
                                }
                                disabled={
                                  updating || report.status === "dismissed"
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-gray-100 border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-40"
                              >
                                <X size={14} />
                                Dismiss
                              </button>

                              {report.status !== "pending" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateReport(report, "pending")
                                  }
                                  disabled={updating}
                                  className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-40"
                                >
                                  <Clock size={14} />
                                  Return to Pending
                                </button>
                              )}

                              {updating && (
                                <span className="inline-flex items-center gap-2 text-xs text-gray-500">
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                  />
                                  Saving...
                                </span>
                              )}
                            </div>

                            {report.reviewed_at && (
                              <p className="text-[11px] text-gray-400 mt-3">
                                Last reviewed:{" "}
                                {formatDateTime(report.reviewed_at)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* REUSABLE COMPONENTS */

function ReportCount({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-black text-gray-900 mt-2">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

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
    <div className="flex justify-between text-sm gap-3">
      <span className="text-gray-500">{label}</span>
      <span className="font-semibold text-gray-800">{value}</span>
    </div>
  );
}

/* STORE TABLE: STATUS ONLY */

function StoreTable({
  stores,
  profiles,
  onUpdateStore,
  updatingStoreId,
}: {
  stores: StoreRecord[];
  profiles: Profile[];
  onUpdateStore: (
    storeId: string,
    newStatus: StoreStatus
  ) => Promise<void>;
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
            <th className="px-5 py-3 font-semibold">Created</th>
            <th className="px-5 py-3 font-semibold">Link</th>
            <th className="px-5 py-3 font-semibold">Manage</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {stores.map((store) => {
            const owner = profiles.find(
              (profile) => profile.id === store.owner_id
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

                <td className="px-5 py-4">
                  <div className="flex flex-col gap-2 min-w-[140px]">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                      Store status
                    </label>

                    <select
                      value={store.status}
                      disabled={updating}
                      onChange={(event) =>
                        onUpdateStore(
                          store.id,
                          event.target.value as StoreStatus
                        )
                      }
                      className="border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white outline-none focus:border-green-700 disabled:opacity-50"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="suspended">Suspended</option>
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

/* ACCOUNT SUBSCRIPTION TABLE */

function AccountSubscriptionTable({
  owners,
  subscriptions,
  updatingAccountId,
  onUpdatePlan,
}: {
  owners: OwnerRecord[];
  subscriptions: AccountSubscriptionRecord[];
  updatingAccountId: string | null;
  onUpdatePlan: (ownerId: string, plan: StorePlan) => Promise<void>;
}) {
  if (owners.length === 0) {
    return <EmptyState message="No store owner accounts found." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50 text-[11px] uppercase tracking-wider text-gray-400">
            <th className="px-5 py-3 font-semibold">Account Owner</th>
            <th className="px-5 py-3 font-semibold">Current Plan</th>
            <th className="px-5 py-3 font-semibold">Subscription</th>
            <th className="px-5 py-3 font-semibold">Store Usage</th>
            <th className="px-5 py-3 font-semibold">Billing</th>
            <th className="px-5 py-3 font-semibold">Expires</th>
            <th className="px-5 py-3 font-semibold">Change Plan</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {owners.map((owner) => {
            const subscription = subscriptions.find(
              (item) => item.owner_id === owner.id
            );

            const plan = subscription?.plan || "free";
            const limit = PLAN_LIMITS[plan];
            const updating = updatingAccountId === owner.id;

            return (
              <tr key={owner.id} className="hover:bg-gray-50/70">
                <td className="px-5 py-4 min-w-[190px]">
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={owner.full_name || "Owner"}
                      image={owner.avatar_url}
                    />

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800">
                        {owner.full_name || "Unnamed Owner"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {owner.phone || "No phone"}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <div className="space-y-1">
                    <StatusBadge status={subscription ? plan : "missing"} />
                    {!subscription && (
                      <p className="text-[10px] text-gray-400">
                        No subscription row
                      </p>
                    )}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <StatusBadge
                    status={subscription?.status || "missing"}
                  />
                </td>

                <td className="px-5 py-4 min-w-[130px]">
                  <p className="text-sm font-semibold text-gray-800">
                    {owner.stores.length} / {limit}
                  </p>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full rounded-full ${
                        owner.stores.length > limit
                          ? "bg-red-500"
                          : "bg-green-700"
                      }`}
                      style={{
                        width: `${Math.min(
                          (owner.stores.length / limit) * 100,
                          100
                        )}%`,
                      }}
                    />
                  </div>
                  {owner.stores.length > limit && (
                    <p className="text-[10px] text-red-600 mt-1">
                      Above current plan limit
                    </p>
                  )}
                </td>

                <td className="px-5 py-4 whitespace-nowrap">
                  <p className="text-sm font-semibold text-gray-700">
                    {formatPrice(subscription?.price || 0)}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">
                    {subscription?.billing_cycle || "—"}
                  </p>
                </td>

                <td className="px-5 py-4 text-xs text-gray-500 whitespace-nowrap">
                  {formatDate(subscription?.expires_at || null)}
                </td>

                <td className="px-5 py-4">
                  <div className="min-w-[130px]">
                    <select
                      value={plan}
                      disabled={updating}
                      onChange={(event) =>
                        onUpdatePlan(
                          owner.id,
                          event.target.value as StorePlan
                        )
                      }
                      className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs bg-white outline-none focus:border-green-700 disabled:opacity-50"
                    >
                      <option value="free">Free</option>
                      <option value="starter">Starter</option>
                      <option value="pro">Pro</option>
                    </select>

                    {updating && (
                      <span className="text-xs text-green-700 flex items-center gap-1 mt-2">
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
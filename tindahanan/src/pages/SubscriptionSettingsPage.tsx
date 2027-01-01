
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useDashboardStore } from "../components/dashboard/DashboardStoreContext";
import { supabase } from "../lib/supabase";
import {
  Crown,
  Check,
  Store,
  CalendarDays,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Zap,
  AlertCircle,
  X,
  Clock,
  MessageSquare,
  Ban,
} from "lucide-react";

import type { StorePlan } from "../types";

interface PlanDefinition {
  id: StorePlan;
  name: string;
  description: string;
  priceLabel: string;
  storeLimit: number;
  features: string[];
  icon: typeof Crown;
}

interface SubscriptionRequest {
  id: string;
  current_plan: StorePlan;
  requested_plan: StorePlan;
  billing_cycle: "monthly" | "yearly";
  request_message: string | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  admin_response: string | null;
  created_at: string;
  reviewed_at: string | null;
}

const plans: PlanDefinition[] = [
  {
    id: "free",
    name: "Free",
    description: "Start your online business with the essentials.",
    priceLabel: "₱0",
    storeLimit: 1,
    icon: Store,
    features: [
      "1 online storefront",
      "Product management",
      "Order management",
      "Customer management",
      "Basic dashboard",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    description: "For growing businesses managing multiple stores.",
    priceLabel: "₱499 / mo",
    storeLimit: 3,
    icon: Zap,
    features: [
      "Up to 3 online storefronts",
      "Product management",
      "Order management",
      "Customer management",
      "Business analytics",
      "More room to grow",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    description: "For businesses ready to scale their operations.",
    priceLabel: "₱1,299 / mo",
    storeLimit: 10,
    icon: Crown,
    features: [
      "Up to 10 online storefronts",
      "Product management",
      "Order management",
      "Customer management",
      "Business analytics",
      "Multi-store management",
      "Priority features",
    ],
  },
];

const formatDate = (date: string | null | undefined) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const formatDateTime = (date: string) =>
  new Date(date).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const getPlanName = (id: StorePlan) =>
  plans.find((plan) => plan.id === id)?.name ?? id;

const statusStyles: Record<SubscriptionRequest["status"], string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-zinc-100 text-zinc-600 border-zinc-200",
};

function SubscriptionSettingsPage() {
  const storeContext = useDashboardStore() as ReturnType<
    typeof useDashboardStore
  > & {
    stores?: Array<{
      id: string;
      name: string;
      slug: string;
      status?: string | null;
      is_active?: boolean | null;
    }>;
    selectedStore?: { id: string; name: string; slug: string } | null;
    setSelectedStore?: (store: unknown) => void;
    selectStore?: (storeId: string) => void;
    refreshStores?: () => Promise<void> | void;
  };

  const {
    accountPlan,
    accountSubscription,
    subscriptionStatus,
    ownedStoreCount,
    storeLimit,
    remainingStoreSlots,
    subscriptionLoading,
    loading,
    refreshSubscription,
  } = storeContext;

  const currentPlan: StorePlan = accountPlan ?? "free";

  const currentPlanDetails =
    plans.find((plan) => plan.id === currentPlan) ?? plans[0];

  const usagePercentage =
    storeLimit > 0
      ? Math.min((ownedStoreCount / storeLimit) * 100, 100)
      : 0;

  const isOverLimit = storeLimit > 0 && ownedStoreCount > storeLimit;
  const excessStoreCount = Math.max(ownedStoreCount - storeLimit, 0);
  const ownedStores = storeContext.stores ?? [];

  const [refreshing, setRefreshing] = useState(false);
  const [selectedPlanForModal, setSelectedPlanForModal] =
    useState<PlanDefinition | null>(null);

  const [billingCycle, setBillingCycle] = useState<
    "monthly" | "yearly"
  >("monthly");

  const [requestMessage, setRequestMessage] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [cancellingRequestId, setCancellingRequestId] =
    useState<string | null>(null);

  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);

  const [planFeedback, setPlanFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const pendingRequest = requests.find(
    (request) => request.status === "pending"
  );

  const loadRequests = useCallback(async () => {
    setRequestsLoading(true);

    try {
      const { data, error } = await supabase
        .from("subscription_change_requests")
        .select(
          "id, current_plan, requested_plan, billing_cycle, request_message, status, admin_response, created_at, reviewed_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setRequests((data ?? []) as SubscriptionRequest[]);
    } catch (error) {
      console.error("Unable to load subscription requests:", error);
      setPlanFeedback({
        type: "error",
        message: "Unable to load your subscription request history.",
      });
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (
      accountSubscription?.billing_cycle === "yearly" ||
      accountSubscription?.billing_cycle === "monthly"
    ) {
      setBillingCycle(accountSubscription.billing_cycle);
    }
  }, [accountSubscription?.billing_cycle]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setPlanFeedback(null);

    try {
      await refreshSubscription();
      await storeContext.refreshStores?.();
      await loadRequests();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!selectedPlanForModal || submittingRequest || pendingRequest) {
      return;
    }

    if (selectedPlanForModal.id === currentPlan) {
      setSelectedPlanForModal(null);
      return;
    }

    setSubmittingRequest(true);
    setPlanFeedback(null);

    try {
      // Resolve the signed-in user first. The subscription request table's
      // INSERT RLS policy requires owner_id to match auth.uid().
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { error } = await supabase
        .from("subscription_change_requests")
        .insert({
          owner_id: user.id,
          current_plan: currentPlan,
          requested_plan: selectedPlanForModal.id,
          billing_cycle:
            selectedPlanForModal.id === "free"
              ? "monthly"
              : billingCycle,
          request_message: requestMessage.trim() || null,
          status: "pending",
        });

      if (error) {
        if (error.code === "23505") {
          throw new Error(
            "You already have a pending subscription request. Please wait for its review."
          );
        }

        throw error;
      }

      await loadRequests();

      setPlanFeedback({
        type: "success",
        message: `Your request to switch to the ${selectedPlanForModal.name} plan has been submitted. It is now awaiting administrator review.`,
      });

      setSelectedPlanForModal(null);
      setRequestMessage("");
    } catch (error) {
      console.error("Subscription request error:", error);

      const errorMessage =
        error && typeof error === "object" && "message" in error
          ? String((error as { message: unknown }).message)
          : error instanceof Error
            ? error.message
            : "Unknown error occurred.";

      setPlanFeedback({
        type: "error",
        message: `Unable to submit your subscription request: ${errorMessage}`,
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (cancellingRequestId) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this pending subscription request?"
    );

    if (!confirmed) return;

    setCancellingRequestId(requestId);
    setPlanFeedback(null);

    try {
      const { error } = await supabase.rpc(
        "cancel_subscription_change_request",
        {
          p_request_id: requestId,
        }
      );

      if (error) throw error;

      await loadRequests();

      setPlanFeedback({
        type: "success",
        message: "Your subscription change request has been cancelled.",
      });
    } catch (error) {
      console.error("Request cancellation error:", error);

      setPlanFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to cancel the request.",
      });
    } finally {
      setCancellingRequestId(null);
    }
  };

  if (subscriptionLoading || loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            className="mx-auto animate-spin text-orange-500"
            size={28}
          />
          <p className="mt-3 text-sm text-zinc-500">
            Loading subscription details...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-10">
      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-orange-600">
            <ShieldCheck size={16} />
            Account Settings
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900">
            Subscription & Plans
          </h1>

          <p className="mt-1 text-sm text-zinc-500">
            Manage your MineYu account subscription and storefront allowance.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void handleRefresh()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* FEEDBACK */}
      {planFeedback && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm ${
            planFeedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {planFeedback.type === "success" ? (
              <Check
                size={18}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
            ) : (
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0 text-rose-600"
              />
            )}
            <p className="font-medium">{planFeedback.message}</p>
          </div>

          <button
            type="button"
            onClick={() => setPlanFeedback(null)}
            className="rounded-lg p-1 text-current/70 transition hover:bg-black/5"
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* PENDING REQUEST NOTICE */}
      {pendingRequest && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 shrink-0 text-amber-600" size={21} />
            <div>
              <h3 className="text-sm font-bold text-amber-950">
                Subscription request awaiting review
              </h3>
              <p className="mt-1 text-sm text-amber-800">
                Your request to change from{" "}
                <strong>{getPlanName(pendingRequest.current_plan)}</strong> to{" "}
                <strong>{getPlanName(pendingRequest.requested_plan)}</strong>{" "}
                has been submitted. You cannot submit another request until
                this one is reviewed or cancelled.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              document
                .getElementById("subscription-requests")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="shrink-0 rounded-xl bg-amber-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-800"
          >
            View request
          </button>
        </div>
      )}

      {/* STORE LIMIT WARNING */}
      {isOverLimit && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-amber-600"
            />
            <div>
              <h3 className="text-sm font-bold">
                Storefront limit exceeded ({ownedStoreCount} / {storeLimit})
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800 sm:text-sm">
                You currently have {excessStoreCount} extra storefront
                {excessStoreCount === 1 ? "" : "s"} beyond your{" "}
                {currentPlanDetails.name} plan allowance.
              </p>
            </div>
          </div>

          <Link
            to="/dashboard/store"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
          >
            <Store size={14} />
            Manage Stores
          </Link>
        </div>
      )}

      {/* CURRENT SUBSCRIPTION */}
      <section className="overflow-hidden rounded-2xl border border-orange-500/20 bg-orange-500 text-white shadow-sm">
        <div className="border-b border-white/15 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-100">
                Current subscription
              </p>

              <h2 className="mt-1 text-xl font-bold">
                {currentPlanDetails.name} Plan
              </h2>
            </div>

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                subscriptionStatus === "active"
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {subscriptionStatus?.toUpperCase() ?? "NO SUBSCRIPTION"}
            </span>
          </div>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-2">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <Crown size={24} />
              </div>

              <div>
                <p className="text-sm font-semibold">
                  {currentPlanDetails.name} Membership
                </p>
                <p className="text-xs text-orange-100">
                  Your account's current plan
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <span className="text-sm text-orange-100">
                  Billing cycle
                </span>
                <span className="text-sm font-semibold capitalize">
                  {accountSubscription?.billing_cycle ?? "Not set"}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <span className="text-sm text-orange-100">
                  Subscription started
                </span>
                <span className="text-sm font-semibold">
                  {formatDate(accountSubscription?.started_at)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-orange-100">
                  Expiration date
                </span>
                <span className="text-sm font-semibold">
                  {accountSubscription?.expires_at
                    ? formatDate(accountSubscription.expires_at)
                    : "No expiration"}
                </span>
              </div>
            </div>
          </div>

          {/* STORE USAGE */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-zinc-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Store usage</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Your account's storefront allowance
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-orange-500 shadow-sm">
                <Store size={19} />
              </div>
            </div>

            <div className="mt-6 flex items-end gap-1">
              <span
                className={`text-4xl font-extrabold tracking-tight ${
                  isOverLimit ? "text-rose-600" : "text-zinc-900"
                }`}
              >
                {ownedStoreCount}
              </span>
              <span className="pb-1 text-lg font-medium text-zinc-400">
                / {storeLimit}
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-200">
              <div
                className={`h-full rounded-full transition-all ${
                  isOverLimit ? "bg-rose-500" : "bg-orange-500"
                }`}
                style={{ width: `${usagePercentage}%` }}
              />
            </div>

            <div className="mt-3 flex justify-between text-xs">
              <span
                className={
                  isOverLimit
                    ? "font-semibold text-rose-600"
                    : "text-zinc-500"
                }
              >
                {isOverLimit
                  ? `${excessStoreCount} over limit`
                  : `${remainingStoreSlots} slot(s) remaining`}
              </span>

              <span className="font-semibold text-zinc-700">
                {Math.round(usagePercentage)}% used
              </span>
            </div>

            {ownedStores.length > 0 && (
              <div className="mt-4 border-t border-zinc-200/80 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Your storefronts
                  </span>
                  <Link
                    to="/dashboard/store"
                    className="text-xs font-semibold text-orange-600 hover:underline"
                  >
                    View all
                  </Link>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ownedStores.slice(0, 6).map((store) => (
                    <Link
                      key={store.id}
                      to="/dashboard/store/settings"
                      onClick={() => {
                        if (
                          typeof storeContext.setSelectedStore === "function"
                        ) {
                          storeContext.setSelectedStore(store);
                        } else if (
                          typeof storeContext.selectStore === "function"
                        ) {
                          storeContext.selectStore(store.id);
                        }
                      }}
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-orange-300 hover:text-orange-600"
                    >
                      {store.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* AVAILABLE PLANS */}
      <section>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
              MineYu Membership
            </p>

            <h2 className="mt-1 text-xl font-bold text-zinc-900">
              Choose your plan
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Submit a request to change your account's subscription.
              Changes require administrator approval.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1">
            <button
              type="button"
              disabled={!!pendingRequest}
              onClick={() => setBillingCycle("monthly")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                billingCycle === "monthly"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              } disabled:opacity-50`}
            >
              Monthly
            </button>

            <button
              type="button"
              disabled={!!pendingRequest}
              onClick={() => setBillingCycle("yearly")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                billingCycle === "yearly"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              } disabled:opacity-50`}
            >
              Yearly
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const isCurrent = plan.id === currentPlan;
            const wouldExceedLimit = ownedStoreCount > plan.storeLimit;

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border bg-white p-6 transition ${
                  isCurrent
                    ? "border-orange-400 shadow-lg shadow-orange-500/10"
                    : "border-zinc-200 shadow-sm hover:border-zinc-300"
                }`}
              >
                {isCurrent && (
                  <span className="absolute right-5 top-5 rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-orange-600">
                    Current plan
                  </span>
                )}

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700">
                  <Icon size={21} />
                </div>

                <h3 className="mt-5 text-lg font-bold text-zinc-900">
                  {plan.name}
                </h3>

                <p className="mt-1 min-h-10 text-sm leading-relaxed text-zinc-500">
                  {plan.description}
                </p>

                <div className="mt-5 flex items-baseline justify-between border-b border-zinc-100 pb-5">
                  <div>
                    <p className="text-3xl font-extrabold text-zinc-900">
                      {plan.storeLimit}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {plan.storeLimit === 1
                        ? "Storefront"
                        : "Storefronts"} included
                    </p>
                  </div>

                  <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700">
                    {plan.priceLabel}
                  </span>
                </div>

                <div className="flex-1 space-y-3 py-5">
                  {plan.features.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-start gap-2.5"
                    >
                      <Check
                        size={16}
                        className="mt-0.5 shrink-0 text-green-600"
                      />
                      <span className="text-sm text-zinc-600">
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>

                {!isCurrent && wouldExceedLimit && (
                  <p className="mb-2 text-xs font-medium text-amber-700">
                    You have {ownedStoreCount} stores (exceeds{" "}
                    {plan.storeLimit}).
                  </p>
                )}

                <button
                  type="button"
                  disabled={isCurrent || !!pendingRequest}
                  onClick={() => {
                    setRequestMessage("");
                    setSelectedPlanForModal(plan);
                  }}
                  className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
                    isCurrent
                      ? "cursor-default bg-orange-50 text-orange-600"
                      : pendingRequest
                        ? "cursor-not-allowed bg-zinc-100 text-zinc-400"
                        : "bg-zinc-900 text-white hover:bg-zinc-800"
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Check size={16} />
                      Current Plan
                    </>
                  ) : pendingRequest ? (
                    <>
                      <Clock size={16} />
                      Request Pending
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      {plan.storeLimit > currentPlanDetails.storeLimit
                        ? `Request ${plan.name} Upgrade`
                        : `Request ${plan.name} Plan`}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SUBSCRIPTION REQUEST HISTORY */}
      <section
        id="subscription-requests"
        className="scroll-mt-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-orange-600">
              <MessageSquare size={17} />
              <span className="text-xs font-bold uppercase tracking-wider">
                Account activity
              </span>
            </div>

            <h2 className="mt-1 text-lg font-bold text-zinc-900">
              Subscription requests
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Track the status of your submitted plan-change requests.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadRequests()}
            disabled={requestsLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={requestsLoading ? "animate-spin" : ""}
            />
            Refresh requests
          </button>
        </div>

        {requestsLoading ? (
          <div className="py-10 text-center text-sm text-zinc-500">
            <RefreshCw
              size={20}
              className="mx-auto mb-2 animate-spin text-orange-500"
            />
            Loading request history...
          </div>
        ) : requests.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-10 text-center">
            <MessageSquare
              size={25}
              className="mx-auto text-zinc-300"
            />
            <p className="mt-2 text-sm font-semibold text-zinc-700">
              No subscription requests yet
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Your plan-change requests will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {requests.map((request) => (
              <div
                key={request.id}
                className="rounded-xl border border-zinc-200 p-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-zinc-900">
                        {getPlanName(request.current_plan)}{" "}
                        <span className="text-zinc-400">→</span>{" "}
                        {getPlanName(request.requested_plan)}
                      </h3>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${statusStyles[request.status]}`}
                      >
                        {request.status}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-zinc-500">
                      Submitted {formatDateTime(request.created_at)}
                    </p>

                    <p className="mt-1 text-xs text-zinc-500">
                      Requested billing: {request.billing_cycle}
                    </p>
                  </div>

                  {request.status === "pending" && (
                    <button
                      type="button"
                      disabled={cancellingRequestId === request.id}
                      onClick={() =>
                        void handleCancelRequest(request.id)
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      {cancellingRequestId === request.id ? (
                        <RefreshCw size={13} className="animate-spin" />
                      ) : (
                        <Ban size={13} />
                      )}
                      Cancel request
                    </button>
                  )}
                </div>

                {request.request_message && (
                  <div className="mt-3 rounded-lg bg-zinc-50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-zinc-400">
                      Your message
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                      {request.request_message}
                    </p>
                  </div>
                )}

                {request.admin_response && (
                  <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-blue-600">
                      Administrator response
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-blue-900">
                      {request.admin_response}
                    </p>
                  </div>
                )}

                {request.reviewed_at && (
                  <p className="mt-3 text-[11px] text-zinc-400">
                    Reviewed {formatDateTime(request.reviewed_at)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BILLING NOTICE */}
      <section className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600">
          <CalendarDays size={19} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-blue-900">
            Billing management is coming soon
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-blue-800/80">
            Plan changes require administrator approval. Automated
            card/GCash checkout, invoices, and renewals will be connected
            when MineYu's billing integration is ready. Submitting a
            request does not charge your account or immediately change
            your current plan.
          </p>
        </div>
      </section>

      {/* REQUEST CONFIRMATION MODAL */}
      {selectedPlanForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                <Crown size={22} />
              </div>

              <button
                type="button"
                disabled={submittingRequest}
                onClick={() => setSelectedPlanForModal(null)}
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <h3 className="mt-4 text-lg font-bold text-zinc-900">
              Request {selectedPlanForModal.name} Plan?
            </h3>

            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
              You're requesting a change from{" "}
              <strong className="text-zinc-900">
                {currentPlanDetails.name}
              </strong>{" "}
              to{" "}
              <strong className="text-zinc-900">
                {selectedPlanForModal.name}
              </strong>
              .
            </p>

            <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">New storefront limit</span>
                <strong className="text-zinc-900">
                  {selectedPlanForModal.storeLimit} storefront(s)
                </strong>
              </div>

              <div className="mt-3 flex justify-between text-xs">
                <span className="text-zinc-500">Requested billing</span>
                <strong className="capitalize text-zinc-900">
                  {selectedPlanForModal.id === "free"
                    ? "No billing"
                    : billingCycle}
                </strong>
              </div>

              <div className="mt-3 flex justify-between text-xs">
                <span className="text-zinc-500">Plan price</span>
                <strong className="text-zinc-900">
                  {selectedPlanForModal.priceLabel}
                </strong>
              </div>
            </div>

            {ownedStoreCount > selectedPlanForModal.storeLimit && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                Warning: You currently own {ownedStoreCount} storefronts,
                which is more than the{" "}
                {selectedPlanForModal.storeLimit} slots included in{" "}
                {selectedPlanForModal.name}.
              </div>
            )}

            <div className="mt-4">
              <label
                htmlFor="request-message"
                className="mb-2 block text-xs font-semibold text-zinc-700"
              >
                Message to administrator (optional)
              </label>

              <textarea
                id="request-message"
                value={requestMessage}
                onChange={(event) =>
                  setRequestMessage(event.target.value)
                }
                maxLength={1000}
                rows={3}
                placeholder="Tell us why you want to change your plan..."
                className="w-full resize-none rounded-xl border border-zinc-200 px-3 py-2.5 text-sm text-zinc-800 outline-none transition placeholder:text-zinc-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />

              <p className="mt-1 text-right text-[10px] text-zinc-400">
                {requestMessage.length}/1000
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-relaxed text-blue-800">
              Your request will be reviewed by a MineYu administrator.
              Your current subscription will remain unchanged until
              approval.
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={submittingRequest}
                onClick={() => setSelectedPlanForModal(null)}
                className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
              >
                Go Back
              </button>

              <button
                type="button"
                disabled={submittingRequest}
                onClick={() => void handleSubmitRequest()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
              >
                {submittingRequest ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Request"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SubscriptionSettingsPage;

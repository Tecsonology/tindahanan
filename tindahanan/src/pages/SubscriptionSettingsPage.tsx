import { useEffect, useState } from "react";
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
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "monthly"
  );
  const [switchingPlan, setSwitchingPlan] = useState(false);
  const [planFeedback, setPlanFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (
      accountSubscription?.billing_cycle === "yearly" ||
      accountSubscription?.billing_cycle === "monthly"
    ) {
      setBillingCycle(accountSubscription.billing_cycle);
    }
  }, [accountSubscription?.billing_cycle]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setPlanFeedback(null);
    try {
      await refreshSubscription();
      await storeContext.refreshStores?.();
    } finally {
      setRefreshing(false);
    }
  };

  
const handleConfirmPlanChange = async () => {
  if (!selectedPlanForModal || switchingPlan) return;

  setSwitchingPlan(true);
  setPlanFeedback(null);

  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      throw new Error("You must be signed in to update your subscription.");
    }

    const now = new Date();
    const isFreePlan = selectedPlanForModal.id === "free";

    const expiresAt = isFreePlan
      ? null
      : new Date(
          now.getTime() +
            (billingCycle === "yearly" ? 365 : 30) *
              24 *
              60 *
              60 *
              1000
        ).toISOString();

    const payload = {
      owner_id: user.id,
      plan: selectedPlanForModal.id,
      status: "active" as const,
      price: isFreePlan
        ? 0
        : selectedPlanForModal.id === "starter"
          ? billingCycle === "yearly" ? 499 * 12 : 499
          : billingCycle === "yearly" ? 1299 * 12 : 1299,
      billing_cycle: billingCycle,
      started_at: now.toISOString(),
      expires_at: expiresAt,
      updated_at: now.toISOString(),
    };

    const { error: upsertError } = await supabase
      .from("account_subscriptions")
      .upsert(payload, {
        onConflict: "owner_id",
      });

    if (upsertError) {
      throw upsertError;
    }

    // Refresh account subscription and store information.
    await refreshSubscription();
    await storeContext.refreshStores?.();

    setPlanFeedback({
      type: "success",
      message: `Your subscription has been updated to ${selectedPlanForModal.name}. You now have ${selectedPlanForModal.storeLimit} storefront slot${selectedPlanForModal.storeLimit === 1 ? "" : "s"}.`,
    });

    setSelectedPlanForModal(null);
  } catch (err) {
    console.error("Subscription update error:", err);

    setPlanFeedback({
      type: "error",
      message:
        err instanceof Error
          ? err.message
          : "Unable to update subscription right now.",
    });
  } finally {
    setSwitchingPlan(false);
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
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* FEEDBACK BANNER */}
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
              <Check size={18} className="mt-0.5 shrink-0 text-emerald-600" />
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
                {currentPlanDetails.name} plan allowance. Upgrade your plan or
                manage your stores to stay within your limit.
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
          {/* PLAN INFORMATION */}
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
                  Your account&apos;s current plan
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <span className="text-sm text-orange-100">Billing cycle</span>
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
                <span className="text-sm text-orange-100">Expiration date</span>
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
                  Your account&apos;s storefront allowance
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
              <span className={isOverLimit ? "font-semibold text-rose-600" : "text-zinc-500"}>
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
                        if (typeof storeContext.setSelectedStore === "function") {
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
              Find the right plan for your growing business.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                billingCycle === "monthly"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("yearly")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                billingCycle === "yearly"
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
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
                        : "Storefronts"}{" "}
                      included
                    </p>
                  </div>
                  <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700">
                    {plan.priceLabel}
                  </span>
                </div>

                <div className="flex-1 space-y-3 py-5">
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-2.5">
                      <Check
                        size={16}
                        className="mt-0.5 shrink-0 text-green-600"
                      />
                      <span className="text-sm text-zinc-600">{feature}</span>
                    </div>
                  ))}
                </div>

                {!isCurrent && wouldExceedLimit && (
                  <p className="mb-2 text-xs font-medium text-amber-700">
                    You have {ownedStoreCount} stores (exceeds {plan.storeLimit}
                    ).
                  </p>
                )}

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => setSelectedPlanForModal(plan)}
                  className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
                    isCurrent
                      ? "cursor-default bg-orange-50 text-orange-600"
                      : "bg-zinc-900 text-white hover:bg-zinc-800"
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Check size={16} />
                      Current Plan
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      {plan.storeLimit > currentPlanDetails.storeLimit
                        ? `Upgrade to ${plan.name}`
                        : `Switch to ${plan.name}`}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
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
            Automated card/GCash checkout, invoices, and renewals will connect
            once MineYu&apos;s payment integration is live. Plan changes above
            update your account subscription record directly.
          </p>
        </div>
      </section>

      {/* PLAN CHANGE CONFIRMATION MODAL */}
      {selectedPlanForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                <Crown size={22} />
              </div>
              <button
                type="button"
                disabled={switchingPlan}
                onClick={() => setSelectedPlanForModal(null)}
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <h3 className="mt-4 text-lg font-bold text-zinc-900">
              Switch to {selectedPlanForModal.name} Plan?
            </h3>
            <p className="mt-1.5 text-sm text-zinc-500">
              This updates your account allowance to{" "}
              <span className="font-semibold text-zinc-900">
                {selectedPlanForModal.storeLimit} storefront
                {selectedPlanForModal.storeLimit === 1 ? "" : "s"}
              </span>{" "}
              on a{" "}
              <span className="font-semibold capitalize text-zinc-900">
                {selectedPlanForModal.id === "free" ? "no-billing" : billingCycle}
              </span>{" "}
              schedule.
            </p>

            {ownedStoreCount > selectedPlanForModal.storeLimit && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                Warning: You currently own {ownedStoreCount} storefronts, which
                is more than the {selectedPlanForModal.storeLimit} slot(s)
                included in {selectedPlanForModal.name}.
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={switchingPlan}
                onClick={() => setSelectedPlanForModal(null)}
                className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={switchingPlan}
                onClick={() => void handleConfirmPlanChange()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
              >
                {switchingPlan ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Confirm Plan"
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


import { useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowLeft,
  Crown,
  Loader2,
  LockKeyhole,
  Store,
  Sparkles,
} from "lucide-react";

import StoreForm from "./components/forms/StoreForm";
import { useDashboardStore } from "./components/dashboard/DashboardStoreContext";
import { supabase } from "./lib/supabase";

import type { NewStore } from "./types";

const PLAN_DETAILS = {
  free: {
    label: "Free",
    limit: 1,
    nextPlan: "Starter",
  },
  starter: {
    label: "Starter",
    limit: 3,
    nextPlan: "Pro",
  },
  pro: {
    label: "Pro",
    limit: 10,
    nextPlan: null,
  },
} as const;

function StoreManagement() {
  const navigate = useNavigate();

  const {
    refreshStores,
    accountPlan,
    accountSubscription,
    subscriptionStatus,
    storeLimit,
    ownedStoreCount,
    remainingStoreSlots,
    canCreateStore,
    loading,
    subscriptionLoading,
  } = useDashboardStore();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const planDetails = PLAN_DETAILS[accountPlan];

  const isAtLimit = ownedStoreCount >= storeLimit;

  const handleCreateStore = async (data: NewStore) => {
    if (saving) return;

    setSaving(true);
    setError(null);

    try {
      // Check the latest account subscription before creation.
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("You must be logged in to create a store.");
      }

      const {
        data: subscription,
        error: subscriptionError,
      } = await supabase
        .from("account_subscriptions")
        .select("plan, status")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (subscriptionError) throw subscriptionError;

      if (!subscription) {
        throw new Error(
          "Your account subscription could not be found. Please contact support."
        );
      }

      if (subscription.status !== "active") {
        throw new Error(
          "Your subscription is not active. Please renew your plan before creating another store."
        );
      }

      const latestPlan = subscription.plan as
        | "free"
        | "starter"
        | "pro";

      const latestLimit = PLAN_DETAILS[latestPlan]?.limit ?? 1;

      // Count stores directly owned by the account.
      const {
        count,
        error: countError,
      } = await supabase
        .from("stores")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq("owner_id", user.id);

      if (countError) throw countError;

      if ((count ?? 0) >= latestLimit) {
        throw new Error(
          `Your ${latestPlan} plan allows a maximum of ${latestLimit} store(s). Please upgrade your plan to create another store.`
        );
      }

      const statusMap: Record<NewStore["status"], string> = {
        active: "active",
        paused: "inactive",
        closed: "suspended",
        suspended: "suspended",
      };

      const { error: insertError } = await supabase
        .from("stores")
        .insert({
          owner_id: user.id,

          // Basic information
          name: data.name,
          slug: data.slug,
          industry: data.industry,
          tagline: data.tagline || null,
          description: data.description || null,

          // Branding
          logo: data.logo || null,
          cover_image: data.coverImage || null,
          brand_color: data.color,
          secondary_color: data.secondaryColor || null,

          // Contact information
          contacts: data.contacts ?? [],
          messenger_url: data.messengerUrl || null,
          address: data.address || null,
          barangay: data.barangay || null,
          city: data.city || null,
          google_maps_url: data.googleMapsUrl || null,
          hours: data.hours ?? null,

          // Fulfillment
          delivery_methods: data.deliveryMethods,
          delivery_fee: data.deliveryFee ?? 0,
          delivery_note: data.deliveryNote || null,

          // Payments
          payment_methods: data.payments.map(
            (payment) => payment.method
          ),
          payments: data.payments,

          // Owner information
          owner_name: data.ownerName || null,
          owner_phone: data.ownerPhone || null,
          owner_email: data.ownerEmail || null,

          // The database trigger will assign the account plan.
          plan: latestPlan,
          status: statusMap[data.status],
          is_featured: false,
        });

      if (insertError) throw insertError;

      await refreshStores();

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Create store error:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your store.";

      if (message.includes("maximum of")) {
        setError(message);
      } else if (
        message.includes("No active account subscription")
      ) {
        setError(
          "Your account subscription is unavailable or inactive. Please contact support."
        );
      } else if (
        message.includes("Authentication required")
      ) {
        setError("Your session has expired. Please log in again.");
      } else {
        setError(message);
      }
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // LOADING STATE
  // ============================================

  if (loading || subscriptionLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          <p className="text-sm text-gray-500">
            Checking your account subscription...
          </p>
        </div>
      </div>
    );
  }

  // ============================================
  // SUBSCRIPTION UNAVAILABLE
  // ============================================

  if (!accountSubscription || !subscriptionStatus) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <LockKeyhole className="w-10 h-10 text-gray-400 mx-auto mb-4" />

          <h2 className="text-xl font-bold text-gray-900">
            Subscription Unavailable
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            We couldn't retrieve your account subscription.
            Please try again or contact support.
          </p>

          <button
            type="button"
            onClick={() => void refreshStores()}
            className="mt-6 px-5 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ============================================
  // INACTIVE SUBSCRIPTION
  // ============================================

  if (subscriptionStatus !== "active") {
    return (
      <div className="max-w-xl mx-auto p-6">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <LockKeyhole className="w-10 h-10 text-amber-600 mx-auto mb-4" />

          <h2 className="text-xl font-bold text-gray-900">
            Subscription Inactive
          </h2>

          <p className="text-sm text-gray-600 mt-2">
            Your account subscription is currently{" "}
            {subscriptionStatus}. Activate your subscription
            to create additional stores.
          </p>
        </div>
      </div>
    );
  }

  // ============================================
  // STORE LIMIT REACHED
  // ============================================

  if (!canCreateStore && isAtLimit) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          <div className="p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mx-auto mb-5">
              <Store className="w-8 h-8 text-orange-500" />
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-3 py-1.5 rounded-full">
              Store limit reached
            </span>

            <h2 className="text-2xl font-bold text-gray-900 mt-4">
              You've reached your store limit
            </h2>

            <p className="text-sm text-gray-500 mt-3 max-w-sm mx-auto">
              Your {planDetails.label} plan allows you to
              manage up to {storeLimit} stores. Upgrade your
              account to create more.
            </p>
          </div>

          <div className="border-t border-gray-100 p-6">
            <div className="flex items-center justify-between text-sm mb-3">
              <span className="text-gray-500">
                Current plan
              </span>
              <span className="font-bold text-gray-900">
                {planDetails.label}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm mb-3">
              <span className="text-gray-500">
                Stores used
              </span>
              <span className="font-bold text-gray-900">
                {ownedStoreCount} / {storeLimit}
              </span>
            </div>

            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-orange-500"
                style={{ width: "100%" }}
              />
            </div>

            {planDetails.nextPlan ? (
              <button
                type="button"
                onClick={() => navigate("/dashboard/settings")}
                className="w-full mt-6 flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-gray-800 transition"
              >
                <Crown size={17} />
                Upgrade to {planDetails.nextPlan}
                <Sparkles size={15} />
              </button>
            ) : (
              <p className="text-center text-sm text-gray-500 mt-5">
                You've reached the maximum store allowance
                for your current plan.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // STORE CREATION FORM
  // ============================================

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-3"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            Create New Store
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Set up another store under your MineYu account.
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2">
          <Crown size={16} className="text-orange-500" />
          <span className="text-sm font-semibold text-orange-700">
            {planDetails.label}
          </span>
        </div>
      </div>

      {/* Store allowance */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Store size={18} className="text-gray-500" />
            <span className="text-sm font-semibold text-gray-900">
              Account store allowance
            </span>
          </div>

          <span className="text-sm font-bold text-gray-900">
            {ownedStoreCount} / {storeLimit}
          </span>
        </div>

        <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-orange-500 transition-all"
            style={{
              width: `${Math.min(
                100,
                (ownedStoreCount / storeLimit) * 100
              )}%`,
            }}
          />
        </div>

        <div className="flex justify-between items-center mt-2">
          <p className="text-xs text-gray-500">
            {remainingStoreSlots} store slot
            {remainingStoreSlots !== 1 ? "s" : ""} remaining
          </p>

          <p className="text-xs text-gray-500">
            {planDetails.label} Plan
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Saving */}
      {saving && (
        <div className="flex items-center gap-2 text-sm text-orange-600 font-medium">
          <Loader2 size={16} className="animate-spin" />
          Creating your store...
        </div>
      )}

      {/* Form */}
      <StoreForm onSubmit={handleCreateStore} />
    </div>
  );
}

export default StoreManagement;

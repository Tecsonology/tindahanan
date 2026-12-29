
import { useState } from "react";
import { useNavigate } from "react-router";

import StoreForm from "./components/forms/StoreForm";
import { useDashboardStore } from "./components/dashboard/DashboardStoreContext";
import { supabase } from "./lib/supabase";

import type { NewStore } from "./types";

function StoreManagement() {
  const navigate = useNavigate();
  const { refreshStores } = useDashboardStore();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateStore = async (data: NewStore) => {
    if (saving) return;

    setSaving(true);
    setError(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("You must be logged in to create a store.");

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
          payment_methods: data.payments.map((payment) => payment.method),
          payments: data.payments,

          // Owner information
          owner_name: data.ownerName || null,
          owner_phone: data.ownerPhone || null,
          owner_email: data.ownerEmail || null,

          // Subscription and status
          plan: data.plan,
          status: statusMap[data.status],
          is_featured: false,
        });

      if (insertError) throw insertError;

      await refreshStores();

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Create store error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your store."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {saving && (
        <p className="text-sm text-orange-600 font-medium">
          Creating your store...
        </p>
      )}

      <StoreForm onSubmit={handleCreateStore} />
    </div>
  );
}

export default StoreManagement;

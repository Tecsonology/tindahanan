
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";
import {
  CheckCircle2,
  Circle,
  Clock,
  Package,
  MapPin,
  ShoppingBag,
  CreditCard,
  RefreshCw,
  AlertCircle,
  Store,
} from "lucide-react";

import { supabase } from "../lib/supabase";

interface OrderItem {
  product_name: string;
  size_name: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  item_note: string | null;
}

interface TrackedOrder {
  id: string;
  order_number: number;
  customer_name: string;
  delivery_method: string | null;
  delivery_address: string | null;
  payment_method: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  notes: string | null;
  status: string;
  payment_status: string;
  paid_at: string | null;
  created_at: string;
  items: OrderItem[];
}

const money = (amount: number) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(amount);

const orderSteps = [
  { key: "confirmed", label: "Order confirmed" },
  { key: "preparing", label: "Preparing your order" },
  { key: "ready", label: "Ready for pickup / delivery" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "completed", label: "Order completed" },
];

const statusAliases: Record<string, string> = {
  pending: "pending",
  confirmed: "confirmed",
  accepted: "confirmed",
  preparing: "preparing",
  ready: "ready",
  ready_for_pickup: "ready",
  out_for_delivery: "out_for_delivery",
  completed: "completed",
  delivered: "completed",
};

function OrderTracking() {
  const { token } = useParams<{ token: string }>();

  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchOrder = useCallback(async (showLoading = false) => {
    if (!token) {
      setError("Invalid tracking link.");
      setLoading(false);
      return;
    }

    if (showLoading) setLoading(true);

    const { data, error: rpcError } = await supabase.rpc(
      "get_public_order_tracking",
      {
        p_tracking_token: token,
      }
    );

    if (rpcError) {
      console.error("Tracking error:", rpcError);
      setError("Unable to retrieve your order. Please try again.");
      setLoading(false);
      return;
    }

    if (!data) {
      setOrder(null);
      setError("We couldn't find an order associated with this tracking link.");
      setLoading(false);
      return;
    }

    setOrder(data as TrackedOrder);
    setError("");
    setLastUpdated(new Date());
    setLoading(false);
  }, [token]);

  useEffect(() => {
    fetchOrder(true);

    // Refresh order and payment status every 5 seconds.
    const interval = window.setInterval(() => {
      fetchOrder(false);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [fetchOrder]);

  const normalizedStatus = order
    ? statusAliases[order.status.toLowerCase()] ?? order.status.toLowerCase()
    : "";

  const isCancelled = normalizedStatus === "cancelled";

  const currentStep = orderSteps.findIndex(
    (step) => step.key === normalizedStatus
  );

  const paymentStatus = order?.payment_status?.toLowerCase() ?? "unpaid";

  const paymentLabel: Record<string, string> = {
    paid: "Payment successful",
    unpaid: "Awaiting payment",
    pending: "Payment processing",
    failed: "Payment failed",
    expired: "Payment expired",
    refunded: "Payment refunded",
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-3 text-gray-500" size={30} />
          <p className="text-gray-500">Loading your order...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-5">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
          <AlertCircle size={45} className="mx-auto text-red-500 mb-4" />
          <h1 className="text-xl font-bold text-gray-900">
            Order not found
          </h1>
          <p className="text-gray-500 mt-2">{error}</p>
          <button
            onClick={() => fetchOrder(true)}
            className="mt-6 px-6 py-3 rounded-xl bg-black text-white"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-5">

        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 mb-3">
            <Store size={22} />
            <span className="font-bold text-xl">MineYu</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Your Order
          </h1>

          <p className="text-gray-500 text-sm mt-1">
            Track your purchase and payment status.
          </p>
        </div>

        {/* Order reference */}
        <section className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-gray-500">Order number</p>
              <h2 className="text-2xl font-bold">
                #{order.order_number}
              </h2>
            </div>

            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
              isCancelled
                ? "bg-red-100 text-red-700"
                : normalizedStatus === "completed"
                ? "bg-green-100 text-green-700"
                : "bg-blue-100 text-blue-700"
            }`}>
              {order.status.replaceAll("_", " ")}
            </span>
          </div>

          <div className="border-t mt-5 pt-4 text-sm text-gray-500">
            Placed on{" "}
            {new Date(order.created_at).toLocaleString("en-PH", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </div>
        </section>

        {/* Payment status */}
        <section className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard size={20} />
            <h2 className="font-bold text-lg">Payment information</h2>
          </div>

          <div className="flex justify-between items-center mb-3">
            <span className="text-gray-500 text-sm">Payment method</span>
            <span className="font-semibold uppercase">
              {order.payment_method || "Not specified"}
            </span>
          </div>

          <div className="flex justify-between items-center gap-3">
            <span className="text-gray-500 text-sm">Payment status</span>

            <span className={`text-sm font-semibold ${
              paymentStatus === "paid"
                ? "text-green-600"
                : paymentStatus === "failed" || paymentStatus === "expired"
                ? "text-red-600"
                : "text-orange-600"
            }`}>
              {paymentLabel[paymentStatus] ?? paymentStatus}
            </span>
          </div>

          {paymentStatus === "paid" && (
            <div className="mt-4 rounded-xl bg-green-50 p-4 flex gap-3">
              <CheckCircle2 className="text-green-600 shrink-0" />
              <div>
                <p className="font-semibold text-green-800">
                  Payment confirmed!
                </p>
                <p className="text-sm text-green-700">
                  Your payment has been recorded.
                </p>
                {order.paid_at && (
                  <p className="text-xs text-green-700 mt-1">
                    {new Date(order.paid_at).toLocaleString("en-PH")}
                  </p>
                )}
              </div>
            </div>
          )}

          {paymentStatus !== "paid" && (
            <div className="mt-4 rounded-xl bg-orange-50 p-4">
              <p className="text-sm text-orange-800">
                Your payment has not yet been confirmed. Please check your
                payment status before attempting another payment.
              </p>
            </div>
          )}
        </section>

        {/* Order progress */}
        <section className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <Package size={20} />
            <h2 className="font-bold text-lg">Order progress</h2>
          </div>

          {isCancelled ? (
            <div className="text-red-600 flex items-center gap-2">
              <AlertCircle />
              <span className="font-semibold">This order was cancelled.</span>
            </div>
          ) : (
            <div className="space-y-6">
              {orderSteps.map((step, index) => {
                const completed =
                  currentStep >= 0 && index <= currentStep;

                const active = index === currentStep;

                // Skip delivery-only step for pickup orders.
                if (
                  order.delivery_method?.toLowerCase() === "pickup" &&
                  step.key === "out_for_delivery"
                ) {
                  return null;
                }

                return (
                  <div key={step.key} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      {completed ? (
                        <CheckCircle2
                          size={23}
                          className="text-green-600"
                        />
                      ) : (
                        <Circle size={23} className="text-gray-300" />
                      )}

                      {index !== orderSteps.length - 1 && (
                        <div className={`w-0.5 h-8 ${
                          completed ? "bg-green-500" : "bg-gray-200"
                        }`} />
                      )}
                    </div>

                    <div>
                      <p className={`font-semibold text-sm ${
                        active ? "text-green-700" :
                        completed ? "text-gray-900" : "text-gray-400"
                      }`}>
                        {step.label}
                      </p>

                      {active && (
                        <p className="text-xs text-gray-500 mt-1">
                          Current order status
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Products */}
        <section className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <ShoppingBag size={20} />
            <h2 className="font-bold text-lg">Items ordered</h2>
          </div>

          <div className="space-y-4">
            {order.items.map((item, index) => (
              <div key={index} className="flex justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm">
                    {item.product_name}
                  </p>

                  {item.size_name && (
                    <p className="text-xs text-gray-500">
                      Size: {item.size_name}
                    </p>
                  )}

                  <p className="text-xs text-gray-500">
                    Qty: {item.quantity} × {money(item.unit_price)}
                  </p>

                  {item.item_note && (
                    <p className="text-xs text-gray-400 mt-1">
                      Note: {item.item_note}
                    </p>
                  )}
                </div>

                <p className="font-semibold text-sm whitespace-nowrap">
                  {money(item.subtotal)}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t mt-5 pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Subtotal</span>
              <span>{money(order.subtotal)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-500">Delivery fee</span>
              <span>{money(order.delivery_fee)}</span>
            </div>

            <div className="flex justify-between font-bold text-lg pt-3 border-t">
              <span>Total</span>
              <span>{money(order.total)}</span>
            </div>
          </div>
        </section>

        {/* Delivery information */}
        <section className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <MapPin size={20} />
            <h2 className="font-bold text-lg">Delivery information</h2>
          </div>

          <p className="text-sm text-gray-500">
            {order.delivery_method?.toUpperCase() || "Not specified"}
          </p>

          {order.delivery_address && (
            <p className="text-sm mt-2">
              {order.delivery_address}
            </p>
          )}

          {order.notes && (
            <div className="mt-4">
              <p className="text-xs text-gray-500">Order notes</p>
              <p className="text-sm mt-1">{order.notes}</p>
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="text-center py-5">
          <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
            <Clock size={14} />
            {lastUpdated
              ? `Last updated: ${lastUpdated.toLocaleTimeString("en-PH")}`
              : "Updating order..."}
          </div>

          <button
            onClick={() => fetchOrder(true)}
            className="mt-3 text-sm font-semibold underline"
          >
            Refresh order status
          </button>

          <p className="text-xs text-gray-400 mt-5">
            Powered by MineYu
          </p>
        </div>

      </div>
    </main>
  );
}

export default OrderTracking;

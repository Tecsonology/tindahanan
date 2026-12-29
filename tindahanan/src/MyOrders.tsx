import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  ClipboardList,
  ExternalLink,
  Store,
  Trash2,
} from "lucide-react";
import {
  getSavedCustomerOrders,
  removeSavedCustomerOrder,
  type SavedCustomerOrder,
} from "./helper/customerOrders";

function MyOrders() {
  const [orders, setOrders] = useState<SavedCustomerOrder[]>([]);

  useEffect(() => {
    setOrders(getSavedCustomerOrders());
  }, []);

  const handleRemove = (trackingToken: string) => {
    removeSavedCustomerOrder(trackingToken);
    setOrders((current) =>
      current.filter((order) => order.trackingToken !== trackingToken)
    );
  };

  return (
    <main className="min-h-screen bg-[#faf9f6] text-stone-900">
      <header className="border-b border-stone-200 bg-white/90">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/icon.png" alt="MineYu" className="h-9 w-9 object-contain" />
            <span className="text-xl font-black tracking-tight">MineYu</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 transition hover:text-[#174b38]"
          >
            <ArrowLeft size={16} /> Home
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#28634b]">
            Customer account tools
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-stone-950 sm:text-4xl">
            My Orders
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-stone-500 sm:text-base">
            Reopen the tracking page for orders you placed on this browser.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf0e9] text-[#20543d]">
              <ClipboardList size={25} />
            </div>
            <h2 className="mt-5 text-lg font-extrabold text-stone-900">
              No saved orders yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-stone-500">
              Once you place an order, its tracking link will appear here so you can easily return to it.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#174b38] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#103b2c]"
            >
              Browse MineYu <ArrowUpRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-stone-500">
                {orders.length} saved {orders.length === 1 ? "order" : "orders"}
              </p>
              <p className="text-xs text-stone-400">Saved on this device</p>
            </div>

            {orders.map((order) => (
              <article
                key={order.trackingToken}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[#28634b]">
                      <Store size={16} />
                      <p className="truncate text-sm font-bold">{order.storeName}</p>
                    </div>
                    <h2 className="mt-2 text-xl font-black text-stone-950">
                      Order #{order.orderNumber}
                    </h2>
                    <p className="mt-1 text-xs text-stone-400">
                      Saved {new Date(order.savedAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/track/${encodeURIComponent(order.trackingToken)}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#174b38] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#103b2c] sm:flex-none"
                    >
                      Track order <ExternalLink size={15} />
                    </Link>
                    <Link
                      to={`/t/${encodeURIComponent(order.storeSlug)}`}
                      className="inline-flex items-center justify-center rounded-xl border border-stone-200 px-4 py-3 text-sm font-semibold text-stone-600 transition hover:bg-stone-50"
                    >
                      Visit store
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemove(order.trackingToken)}
                      aria-label={`Remove order ${order.orderNumber} from this device`}
                      title="Remove from My Orders"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 text-stone-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="mt-8 text-xs leading-6 text-stone-400">
          Your saved list is stored only in this browser. Clearing browser data or using another device/browser may remove or hide these shortcuts. Keep your tracking link somewhere safe if you need to access an order elsewhere.
        </p>
      </section>
    </main>
  );
}

export default MyOrders;

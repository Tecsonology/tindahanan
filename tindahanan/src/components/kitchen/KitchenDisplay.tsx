import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, Bell, BellOff, ChefHat, Check, Clock3, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";

interface Order {
  id: string; store_id: string; order_number: number; customer_name: string;
  delivery_method: string | null; delivery_address: string | null; notes: string | null;
  payment_method: string | null; payment_status: string; subtotal: number;
  delivery_fee: number; total: number; status: string; created_at: string;
}
interface OrderItem {
  id: string; order_id: string; product_name: string; size_name: string | null;
  quantity: number; item_note: string | null;
}

const stages = [
  { status: "pending", title: "New orders", hint: "Needs confirmation", color: "amber" },
  { status: "confirmed", title: "Confirmed", hint: "Waiting to prepare", color: "sky" },
  { status: "preparing", title: "Preparing", hint: "In the kitchen", color: "orange" },
  { status: "ready", title: "Ready", hint: "Ready for handoff", color: "emerald" },
] as const;

const nextStage: Record<string, string> = {
  pending: "confirmed", confirmed: "preparing", preparing: "ready", ready: "completed",
};
const activeStatuses = ["pending", "confirmed", "preparing", "ready"];

const money = (value: number) => new Intl.NumberFormat("en-PH", {
  style: "currency", currency: "PHP", maximumFractionDigits: 2,
}).format(value);

const time = (value: string) => new Date(value).toLocaleTimeString("en-PH", {
  hour: "numeric", minute: "2-digit",
});

const elapsed = (value: string) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m ago`;
};

function KitchenDisplay() {
  const { selectedStore, loading: storeLoading } = useDashboardStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [notice, setNotice] = useState("");
  const audioRef = useRef<AudioContext | null>(null);
  const seenIds = useRef(new Set<string>());

  const playSound = useCallback(async () => {
    if (!soundOn) return;
    try {
      const Ctx = window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = audioRef.current || new Ctx();
      audioRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();

      [880, 1175, 880].forEach((frequency, index) => {
        const start = ctx.currentTime + index * 0.22;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.3);
      });
    } catch (e) {
      console.error("Kitchen notification sound failed:", e);
    }
  }, [soundOn]);

  const enableSound = async () => {
    try {
      const Ctx = window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = audioRef.current || new Ctx();
        audioRef.current = ctx;
        await ctx.resume();
      }
      setSoundOn(true);
      // Play a short test tone so the staff knows sound is enabled.
      const ctx = audioRef.current;
      if (ctx) {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.frequency.value = 880;
        gain.gain.value = 0.12;
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.16);
      }
    } catch (e) {
      console.error(e);
      setError("Could not enable audio. Check your browser's site sound permissions.");
    }
  };

  const loadOrders = useCallback(async () => {
    if (!selectedStore) {
      setOrders([]); setItems([]); setLoading(false); return;
    }
    try {
      setLoading(true); setError("");
      const { data, error: orderError } = await supabase.from("orders")
        .select("*").eq("store_id", selectedStore.id)
        .in("status", activeStatuses).order("created_at", { ascending: true });
      if (orderError) throw orderError;

      const list = (data || []).map((o) => ({
        ...o, order_number: Number(o.order_number), subtotal: Number(o.subtotal),
        delivery_fee: Number(o.delivery_fee), total: Number(o.total),
      })) as Order[];
      const ids = list.map((o) => o.id);
      let itemList: OrderItem[] = [];
      if (ids.length) {
        const result = await supabase.from("order_items")
          .select("id,order_id,product_name,size_name,quantity,item_note")
          .in("order_id", ids).order("created_at", { ascending: true });
        if (result.error) throw result.error;
        itemList = (result.data || []).map((i) => ({
          ...i, quantity: Number(i.quantity),
        })) as OrderItem[];
      }
      setOrders(list);
      setItems(itemList);
      seenIds.current = new Set(list.map((o) => o.id));
    } catch (e) {
      console.error("Kitchen orders load failed:", e);
      setError(e instanceof Error ? e.message : "Unable to load kitchen orders.");
    } finally {
      setLoading(false);
    }
  }, [selectedStore?.id]);

  useEffect(() => {
    if (!storeLoading) void loadOrders();
  }, [storeLoading, loadOrders]);

  useEffect(() => {
    if (!selectedStore || storeLoading) return;
    const storeId = selectedStore.id;
    const channel = supabase.channel(`kitchen-display-${storeId}`)
      .on("postgres_changes", {
        event: "*", schema: "public", table: "orders", filter: `store_id=eq.${storeId}`,
      }, (payload) => {
        if (payload.eventType === "INSERT") {
          const raw = payload.new as Record<string, unknown>;
          const incoming = {
            ...raw,
            id: String(raw.id), store_id: String(raw.store_id),
            order_number: Number(raw.order_number ?? 0),
            customer_name: String(raw.customer_name ?? "Customer"),
            delivery_method: raw.delivery_method ? String(raw.delivery_method) : null,
            delivery_address: raw.delivery_address ? String(raw.delivery_address) : null,
            notes: raw.notes ? String(raw.notes) : null,
            payment_method: raw.payment_method ? String(raw.payment_method) : null,
            payment_status: String(raw.payment_status ?? "unpaid"),
            subtotal: Number(raw.subtotal ?? 0), delivery_fee: Number(raw.delivery_fee ?? 0),
            total: Number(raw.total ?? 0), status: String(raw.status ?? "pending"),
            created_at: String(raw.created_at ?? new Date().toISOString()),
          } as Order;

          if (!seenIds.current.has(incoming.id)) {
            seenIds.current.add(incoming.id);
            if (activeStatuses.includes(incoming.status)) {
              setOrders((current) => [incoming, ...current.filter((o) => o.id !== incoming.id)]);
              setNotice(`New order #${incoming.order_number} received`);
              void playSound();
              void supabase.from("order_items")
                .select("id,order_id,product_name,size_name,quantity,item_note")
                .eq("order_id", incoming.id).order("created_at", { ascending: true })
                .then(({ data: rows, error: itemError }) => {
                  if (itemError) { console.error(itemError); return; }
                  const fresh = (rows || []).map((i) => ({
                    ...i, quantity: Number(i.quantity),
                  })) as OrderItem[];
                  setItems((current) => [...current.filter((i) => i.order_id !== incoming.id), ...fresh]);
                });
            }
          }
        } else if (payload.eventType === "UPDATE") {
          const raw = payload.new as Record<string, unknown>;
          const id = String(raw.id);
          const status = String(raw.status ?? "");
          if (activeStatuses.includes(status)) {
            setOrders((current) => current.map((o) => o.id === id ? { ...o, status } : o));
          } else {
            setOrders((current) => current.filter((o) => o.id !== id));
          }
        } else if (payload.eventType === "DELETE") {
          const id = String((payload.old as Record<string, unknown>).id);
          setOrders((current) => current.filter((o) => o.id !== id));
          setItems((current) => current.filter((i) => i.order_id !== id));
        }
      }).subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Kitchen realtime subscription:", status);
        }
      });

    return () => { void supabase.removeChannel(channel); };
  }, [selectedStore?.id, storeLoading, playSound]);

  useEffect(() => () => {
    if (audioRef.current) void audioRef.current.close();
  }, []);

  const grouped = useMemo(() => stages.map((stage) => ({
    ...stage, orders: orders.filter((o) => o.status === stage.status),
  })), [orders]);

  const changeStatus = async (order: Order) => {
    if (!selectedStore) return;
    const status = nextStage[order.status];
    if (!status) return;
    try {
      setUpdating(order.id); setError("");
      const { error: updateError } = await supabase.from("orders")
        .update({ status }).eq("id", order.id).eq("store_id", selectedStore.id);
      if (updateError) throw updateError;
      if (status === "completed") {
        setOrders((current) => current.filter((o) => o.id !== order.id));
      } else {
        setOrders((current) => current.map((o) => o.id === order.id ? { ...o, status } : o));
      }
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Unable to update order status.");
    } finally {
      setUpdating(null);
    }
  };

  if (storeLoading || loading) return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-stone-500">
      <RefreshCw className="animate-spin text-emerald-700" size={28} />
      <p className="text-sm">Loading kitchen display...</p>
    </div>
  );

  if (!selectedStore) return (
    <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
      <ChefHat className="mx-auto mb-3 text-emerald-700" size={34} />
      <h2 className="font-semibold text-stone-900">No store selected</h2>
      <p className="mt-2 text-sm text-stone-500">Select a store to view its kitchen orders.</p>
    </div>
  );

  const columnStyles: Record<string, string> = {
    amber: "border-amber-300 bg-amber-50 text-amber-900",
    sky: "border-sky-300 bg-sky-50 text-sky-900",
    orange: "border-orange-300 bg-orange-50 text-orange-900",
    emerald: "border-emerald-300 bg-emerald-50 text-emerald-900",
  };

  return (
    <main className="min-h-[calc(100vh-2rem)] space-y-5 text-stone-900">
      <header className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/dashboard/orders" aria-label="Back to orders" className="rounded-xl border border-stone-200 p-2 text-stone-500 hover:bg-stone-50">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800"><ChefHat size={25} /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">MineYu Kitchen</p>
            <h1 className="text-xl font-bold sm:text-2xl">Kitchen Display</h1>
            <p className="text-sm text-stone-500">{selectedStore.name}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void loadOrders()} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50">
            <RefreshCw size={16} /> Refresh
          </button>
          <button onClick={() => soundOn ? setSoundOn(false) : void enableSound()} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${soundOn ? "bg-emerald-700 text-white" : "bg-amber-100 text-amber-900 hover:bg-amber-200"}`}>
            {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
            {soundOn ? "Sound on" : "Enable sound"}
          </button>
        </div>
      </header>

      {!soundOn && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <Bell className="mt-0.5 shrink-0" size={19} />
          <div><p className="text-sm font-semibold">Enable new-order sound</p>
            <p className="mt-1 text-xs leading-5">Click “Enable sound” once. Browsers require a user interaction before they allow notification audio.</p>
          </div>
        </div>
      )}
      {notice && <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
        <span className="flex items-center gap-2"><Bell size={17} />{notice}</span>
        <button onClick={() => setNotice("")} className="text-xs hover:underline">Dismiss</button>
      </div>}
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {grouped.map((column) => (
          <section key={column.status} className={`min-w-0 overflow-hidden rounded-2xl border-t-4 bg-stone-100/80 ${columnStyles[column.color]}`}>
            <div className={`flex items-center justify-between gap-3 px-4 py-4 ${columnStyles[column.color]}`}>
              <div><h2 className="font-bold">{column.title}</h2><p className="mt-0.5 text-xs opacity-75">{column.hint}</p></div>
              <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-white/80 px-2 text-sm font-bold">{column.orders.length}</span>
            </div>
            <div className="min-h-48 space-y-3 p-3">
              {column.orders.length === 0 ? (
                <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white/60 px-4 text-center">
                  <ChefHat size={23} className="text-stone-300" /><p className="mt-2 text-xs text-stone-400">No orders in this stage</p>
                </div>
              ) : column.orders.map((order) => {
                const lines = items.filter((i) => i.order_id === order.id);
                const next = nextStage[order.status];
                return (
                  <article key={order.id} className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                    <div className="border-b border-stone-100 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div><p className="text-lg font-extrabold">#{order.order_number}</p><p className="mt-0.5 text-sm font-semibold">{order.customer_name}</p></div>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-semibold text-stone-600"><Clock3 size={12} />{time(order.created_at)}</span>
                      </div>
                      <p className="mt-2 text-xs text-stone-400">{elapsed(order.created_at)}</p>
                    </div>
                    <div className="space-y-3 p-4">
                      <div className="space-y-3">
                        {lines.length === 0 ? <p className="text-xs text-stone-400">Loading order items...</p> : lines.map((item) => (
                          <div key={item.id} className="flex gap-3">
                            <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-emerald-50 px-1 text-sm font-bold text-emerald-800">{item.quantity}×</span>
                            <div className="min-w-0 flex-1"><p className="text-sm font-semibold leading-5">{item.product_name}</p>
                              {item.size_name && <p className="text-xs text-stone-500">{item.size_name}</p>}
                              {item.item_note && <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800">Note: {item.item_note}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                      {order.notes && <div className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900"><b>Order note: </b>{order.notes}</div>}
                      <div className="border-t border-stone-100 pt-3 text-xs text-stone-500">
                        <div className="flex justify-between gap-2"><span className="capitalize">{order.delivery_method || "No delivery method"}</span><b className="text-stone-900">{money(order.total)}</b></div>
                        {order.delivery_method?.toLowerCase() !== "pickup" && order.delivery_address && <p className="mt-1 break-words">{order.delivery_address}</p>}
                        <p className="mt-1">Payment: <b className="uppercase">{order.payment_method || "Not specified"}</b> · {order.payment_status}</p>
                      </div>
                      {next && <button disabled={updating === order.id} onClick={() => void changeStatus(order)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60">
                        {updating === order.id ? <RefreshCw size={16} className="animate-spin" /> : <Check size={16} />}
                        {updating === order.id ? "Updating..." : next === "confirmed" ? "Accept order" : next === "preparing" ? "Start preparing" : next === "ready" ? "Mark as ready" : "Complete order"}
                      </button>}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <p className="flex items-center justify-center gap-2 pb-4 text-xs text-stone-400">
        {soundOn ? <Volume2 size={13} /> : <BellOff size={13} />}
        Live order updates · {soundOn ? "notification sound enabled" : "sound is off"}
      </p>
    </main>
  );
}

export default KitchenDisplay;

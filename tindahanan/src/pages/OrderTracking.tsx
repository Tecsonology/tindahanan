
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import {
  Check,
  CheckCircle2,
  Clock,
  Package,
  MapPin,
  ShoppingBag,
  CreditCard,
  RefreshCw,
  AlertCircle,
  Truck,
  ChefHat,
  Receipt,
  XCircle,
  Gamepad2,
  RotateCcw,
  Pause,
  Play,
  Trophy,
} from "lucide-react";

import { supabase } from "../lib/supabase";

interface OrderItem {
  product_name: string;
  size_name: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface TrackedOrder {
  order_number: number;
  delivery_method: string | null;
  payment_method: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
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

const statusAliases: Record<string, string> = {
  pending: "pending",
  confirmed: "confirmed",
  accepted: "confirmed",
  preparing: "preparing",
  ready: "ready",
  ready_for_pickup: "ready",
  delivering: "out_for_delivery",
  completed: "completed",
  delivered: "completed",
  cancelled: "cancelled",
};

const statusConfig: Record<
  string,
  { label: string; pillClass: string; dotClass: string }
> = {
  pending: {
    label: "Pending",
    pillClass: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dotClass: "bg-amber-500",
  },
  confirmed: {
    label: "Confirmed",
    pillClass: "bg-sky-50 text-sky-700 ring-sky-600/20",
    dotClass: "bg-sky-500",
  },
  preparing: {
    label: "Preparing",
    pillClass: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
    dotClass: "bg-indigo-500",
  },
  ready: {
    label: "Ready",
    pillClass: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dotClass: "bg-emerald-500",
  },
  out_for_delivery: {
    label: "Out for delivery",
    pillClass: "bg-blue-50 text-blue-700 ring-blue-600/20",
    dotClass: "bg-blue-500",
  },
  completed: {
    label: "Completed",
    pillClass: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dotClass: "bg-emerald-500",
  },
  cancelled: {
    label: "Cancelled",
    pillClass: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dotClass: "bg-rose-500",
  },
};

const paymentLabel: Record<string, string> = {
  paid: "Payment successful",
  unpaid: "Awaiting payment",
  pending: "Payment processing",
  failed: "Payment failed",
  expired: "Payment expired",
  refunded: "Payment refunded",
};

interface FallingItem {
  id: number;
  x: number;
  y: number;
  vy: number;
  radius: number;
  emoji: string;
  points: number;
  isHazard: boolean;
}

const GOOD_ITEMS = [
  { emoji: "🧋", points: 10 },
  { emoji: "🥐", points: 15 },
  { emoji: "⭐", points: 25 },
];

const HIGH_SCORE_KEY = "mineyu_catch_best_score";

function WaitingMiniGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const spawnTimerRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);
  const basketXRef = useRef<number>(0.5);

  const keysRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const itemsRef = useRef<FallingItem[]>([]);
  const scoreRef = useRef<number>(0);
  const livesRef = useRef<number>(3);

  const [expanded, setExpanded] = useState(false);

  const [phase, setPhase] = useState<
    "idle" | "playing" | "paused" | "gameover"
  >("idle");

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);

  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(HIGH_SCORE_KEY);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const updateBestScore = useCallback((candidate: number) => {
    setBestScore((prev) => {
      const next = Math.max(prev, candidate);

      try {
        window.localStorage.setItem(HIGH_SCORE_KEY, String(next));
      } catch {
        // Ignore storage errors.
      }

      return next;
    });
  }, []);

  const startGame = useCallback(() => {
    itemsRef.current = [];
    scoreRef.current = 0;
    livesRef.current = 3;
    basketXRef.current = 0.5;
    spawnTimerRef.current = 0;
    lastTimeRef.current = 0;

    setScore(0);
    setLives(3);
    setExpanded(true);
    setPhase("playing");
  }, []);

  const closeGame = useCallback(() => {
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }

    setPhase("idle");
    setExpanded(false);
  }, []);

  const togglePause = useCallback(() => {
    setPhase((prev) =>
      prev === "playing" ? "paused" : "playing"
    );
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = true;
      }

      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keysRef.current.left = false;
      }

      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keysRef.current.right = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (!expanded || phase !== "playing") {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }

      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const basketWidth = 76;
    const basketHeight = 14;
    const basketY = height - 28;

    const step = (timestamp: number) => {
      if (!lastTimeRef.current) {
        lastTimeRef.current = timestamp;
      }

      const dt = Math.min(
        (timestamp - lastTimeRef.current) / 1000,
        0.05
      );

      lastTimeRef.current = timestamp;

      const moveSpeed = 0.72;

      if (keysRef.current.left) {
        basketXRef.current = Math.max(
          0.1,
          basketXRef.current - moveSpeed * dt
        );
      }

      if (keysRef.current.right) {
        basketXRef.current = Math.min(
          0.9,
          basketXRef.current + moveSpeed * dt
        );
      }

      spawnTimerRef.current += dt;

      const spawnInterval = Math.max(
        0.42,
        0.95 - scoreRef.current * 0.002
      );

      if (spawnTimerRef.current >= spawnInterval) {
        spawnTimerRef.current = 0;

        const isHazard = Math.random() < 0.24;

        const good =
          GOOD_ITEMS[
            Math.floor(Math.random() * GOOD_ITEMS.length)
          ];

        itemsRef.current.push({
          id: nextIdRef.current++,
          x: 28 + Math.random() * (width - 56),
          y: -18,
          vy:
            135 +
            Math.random() * 85 +
            Math.min(scoreRef.current * 0.4, 110),
          radius: 15,
          emoji: isHazard ? "🔥" : good.emoji,
          points: isHazard ? 0 : good.points,
          isHazard,
        });
      }

      const basketPxX = basketXRef.current * width;
      const remaining: FallingItem[] = [];

      let scoreChanged = false;
      let livesChanged = false;

      for (const item of itemsRef.current) {
        item.y += item.vy * dt;

        const withinX =
          Math.abs(item.x - basketPxX) <=
          basketWidth / 2 + item.radius * 0.55;

        const withinY =
          item.y + item.radius >= basketY &&
          item.y - item.radius <= basketY + basketHeight;

        if (withinX && withinY) {
          if (item.isHazard) {
            livesRef.current -= 1;
            livesChanged = true;
          } else {
            scoreRef.current += item.points;
            scoreChanged = true;
            updateBestScore(scoreRef.current);
          }

          continue;
        }

        if (item.y - item.radius <= height) {
          remaining.push(item);
        }
      }

      itemsRef.current = remaining;

      if (scoreChanged) {
        setScore(scoreRef.current);
      }

      if (livesChanged) {
        setLives(livesRef.current);

        if (livesRef.current <= 0) {
          updateBestScore(scoreRef.current);
          setPhase("gameover");
          return;
        }
      }

      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = "rgba(148, 163, 184, 0.22)";

      for (let gx = 20; gx < width; gx += 28) {
        for (let gy = 20; gy < height; gy += 28) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (const item of itemsRef.current) {
        ctx.font = "22px sans-serif";
        ctx.fillText(item.emoji, item.x, item.y);
      }

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();

      ctx.roundRect(
        basketPxX - basketWidth / 2,
        basketY,
        basketWidth,
        basketHeight,
        7
      );

      ctx.fill();

      ctx.fillStyle = "#e2e8f0";

      ctx.fillRect(
        basketPxX - basketWidth / 2 + 10,
        basketY + 4,
        basketWidth - 20,
        2
      );

      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);

    return () => {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
    };
  }, [expanded, phase, updateBestScore]);

  const handlePointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (phase !== "playing") return;

    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;

    basketXRef.current = Math.max(0.1, Math.min(0.9, ratio));
  };

  return (
    <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/80">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-600/15">
            <Gamepad2 className="h-4.5 w-4.5" />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              MineYu Catch
            </h2>

            <p className="text-xs text-slate-500">
              Optional mini-game while you wait
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            {bestScore}
          </div>

          {!expanded ? (
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 active:scale-95"
            >
              <Play className="h-3.5 w-3.5" />
              Play game
            </button>
          ) : (
            <button
              type="button"
              onClick={closeGame}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
            >
              Hide
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold tabular-nums text-slate-900">
                Score: {score}
              </span>

              <span className="text-slate-400">•</span>

              <span className="font-medium text-slate-600">
                Lives: {"❤️".repeat(Math.max(0, lives)) || "0"}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {(phase === "playing" || phase === "paused") && (
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
                >
                  {phase === "paused" ? (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/90">
            <canvas
              ref={canvasRef}
              width={540}
              height={240}
              onPointerMove={handlePointerMove}
              onPointerDown={handlePointerMove}
              className="block h-[220px] w-full touch-none select-none cursor-ew-resize"
            />

            {phase !== "playing" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/85 px-6 text-center backdrop-blur-[2px]">
                {phase === "paused" && (
                  <>
                    <p className="text-sm font-semibold text-slate-900">
                      Game paused
                    </p>

                    <button
                      type="button"
                      onClick={togglePause}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Resume
                    </button>
                  </>
                )}

                {phase === "gameover" && (
                  <>
                    <p className="text-sm font-semibold text-slate-900">
                      Nice run! Final score: {score}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Best score: {bestScore}
                    </p>

                    <button
                      type="button"
                      onClick={startGame}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Play again
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function OrderTracking() {
  const { token } = useParams<{ token: string }>();

  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchOrder = useCallback(
    async (mode: "initial" | "manual" | "silent" = "silent") => {
      if (!token || !/^[a-f0-9]{64}$/.test(token)) {
        setOrder(null);
        setError("Invalid tracking link.");
        setLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (mode === "initial") setLoading(true);
      if (mode === "manual") setIsRefreshing(true);

      try {
        const { data, error: rpcError } = await supabase.rpc(
          "get_public_order_tracking",
          {
            p_tracking_token: token,
          }
        );

        if (rpcError) {
          console.error("Tracking error:", rpcError);

          if (mode !== "silent") {
            setError("Unable to retrieve your order. Please try again.");
          }

          return;
        }

        if (!data) {
          setOrder(null);
          setError(
            "We couldn't find an order associated with this tracking link."
          );
          return;
        }

        setOrder(data as TrackedOrder);
        setError("");
        setLastUpdated(new Date());
      } catch (err) {
        console.error("Unexpected tracking error:", err);

        if (mode !== "silent") {
          setError("Unable to retrieve your order. Please try again.");
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    fetchOrder("initial");

    const interval = window.setInterval(() => {
      fetchOrder("silent");
    }, 5000);

    return () => window.clearInterval(interval);
  }, [fetchOrder]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
            <RefreshCw className="h-5 w-5 animate-spin text-slate-700" />
          </div>

          <p className="text-sm font-medium text-slate-600">
            Fetching your order details...
          </p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200/80">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-7 w-7" />
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Order not found
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {error || "We couldn't find this order."}
          </p>

          <button
            onClick={() => fetchOrder("initial")}
            disabled={isRefreshing}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  const normalizedStatus =
    statusAliases[order.status.toLowerCase()] ??
    order.status.toLowerCase();

  const isCancelled = normalizedStatus === "cancelled";
  const deliveryMethod =
    order.delivery_method?.toLowerCase().trim() ?? "";

  const isPickup = deliveryMethod === "pickup";
  const isDelivery = !isPickup;
  const isFinished =
    isCancelled || normalizedStatus === "completed";

  const orderSteps = [
    {
      key: "confirmed",
      label: "Order confirmed",
      description: "We've received your order.",
      icon: Receipt,
    },
    {
      key: "preparing",
      label: "Preparing your order",
      description: "Our team is putting your items together.",
      icon: ChefHat,
    },
    {
      key: "ready",
      label: isPickup ? "Ready for pickup" : "Ready for dispatch",
      description: isPickup
        ? "Your order is waiting at the store."
        : "Packed and waiting for our rider.",
      icon: Package,
    },
    ...(isDelivery
      ? [
          {
            key: "out_for_delivery",
            label: "Out for delivery",
            description: "Your order is on the way to you.",
            icon: Truck,
          },
        ]
      : []),
    {
      key: "completed",
      label: isPickup ? "Order picked up" : "Order delivered",
      description: "Thank you for ordering from MineYu!",
      icon: CheckCircle2,
    },
  ];

  const currentStep = orderSteps.findIndex(
    (step) => step.key === normalizedStatus
  );

  const paymentStatus =
    order.payment_status?.toLowerCase() ?? "unpaid";

  const badge = statusConfig[normalizedStatus] ?? {
    label: order.status.replaceAll("_", " "),
    pillClass: "bg-slate-100 text-slate-700 ring-slate-500/20",
    dotClass: "bg-slate-500",
  };

  return (
    <main className="min-h-screen bg-slate-50/80 py-8 px-4 sm:py-12 text-slate-900">
      <div className="mx-auto max-w-xl space-y-4">
        {/* Top Brand Bar */}
        <header className="flex items-center justify-between px-1 pb-2">
          <div className="flex items-center gap-2.5">
            <img src="/flat-logo.png" alt="MineYu" className="w-10" />

            <div>
              <span className="block text-base font-bold leading-none tracking-tight text-slate-900">
                MineYu
              </span>

              <span className="text-xs text-slate-500">
                Order Tracking
              </span>
            </div>
          </div>

          <button
            onClick={() => fetchOrder("manual")}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-slate-200/80 transition hover:bg-slate-50 active:scale-95 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />

            {isRefreshing ? "Refreshing" : "Refresh"}
          </button>
        </header>

        {/* Hero Status Card */}
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/80">
          <div className="p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Order Number
                </p>

                <h1 className="mt-1 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                  #{order.order_number}
                </h1>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ring-1 ring-inset ${badge.pillClass}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`}
                />

                {badge.label}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" />

              <span>
                Placed on{" "}
                {new Date(order.created_at).toLocaleString("en-PH", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
          </div>

          {/* Progress Timeline */}
          <div className="border-t border-slate-100 bg-slate-50/50 p-6 sm:p-7">
            {isCancelled ? (
              <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 ring-1 ring-inset ring-rose-600/15">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />

                <div>
                  <p className="text-sm font-semibold text-rose-900">
                    Order cancelled
                  </p>

                  <p className="mt-0.5 text-xs text-rose-700">
                    This order has been cancelled and will not be fulfilled.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-0">
                {orderSteps.map((step, index) => {
                  const isCompleted =
                    currentStep >= 0 && index < currentStep;

                  const isActive = index === currentStep;
                  const isLast = index === orderSteps.length - 1;
                  const Icon = step.icon;

                  return (
                    <div key={step.key} className="relative flex gap-4">
                      {!isLast && (
                        <div
                          className={`absolute left-[15px] top-8 bottom-0 w-0.5 transition-colors ${
                            isCompleted
                              ? "bg-emerald-500"
                              : "bg-slate-200"
                          }`}
                        />
                      )}

                      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all">
                        {isCompleted ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                            <Check className="h-4 w-4 stroke-[2.5]" />
                          </div>
                        ) : isActive ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm ring-4 ring-slate-200/70">
                            <Icon className="h-4 w-4" />
                          </div>
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-300 ring-1 ring-slate-200">
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </div>

                      <div
                        className={`min-w-0 flex-1 ${
                          isLast ? "pb-0" : "pb-6"
                        }`}
                      >
                        <p
                          className={`text-sm font-semibold leading-8 ${
                            isActive
                              ? "text-slate-900"
                              : isCompleted
                              ? "text-emerald-700"
                              : "text-slate-400"
                          }`}
                        >
                          {step.label}
                        </p>

                        {(isActive ||
                          (currentStep === -1 && index === 0)) && (
                          <p className="-mt-1 text-xs text-slate-500">
                            {step.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Mini-game while waiting */}
        {!isFinished && <WaitingMiniGame />}

        {/* Payment & Delivery Grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Payment Card */}
          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
            <div className="mb-3.5 flex items-center gap-2 text-slate-900">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <CreditCard className="h-4 w-4" />
              </div>

              <h2 className="text-sm font-semibold">Payment</h2>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Method</span>

                <span className="font-semibold uppercase text-slate-900">
                  {order.payment_method || "—"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Status</span>

                <span
                  className={`font-semibold ${
                    paymentStatus === "paid"
                      ? "text-emerald-600"
                      : paymentStatus === "failed" ||
                        paymentStatus === "expired"
                      ? "text-rose-600"
                      : "text-amber-600"
                  }`}
                >
                  {paymentLabel[paymentStatus] ?? paymentStatus}
                </span>
              </div>
            </div>

            {paymentStatus === "paid" ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-emerald-50 p-3 ring-1 ring-inset ring-emerald-600/15">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-emerald-900">
                    Confirmed
                  </p>

                  {order.paid_at && (
                    <p className="mt-0.5 text-[11px] text-emerald-700">
                      {new Date(order.paid_at).toLocaleString("en-PH", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-amber-50 p-3 ring-1 ring-inset ring-amber-600/15">
                <p className="text-[11px] leading-relaxed text-amber-800">
                  Not yet confirmed. Please verify before retrying payment.
                </p>
              </div>
            )}
          </section>

          {/* Pickup / Delivery Card */}
          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
            <div className="mb-3.5 flex items-center gap-2 text-slate-900">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <MapPin className="h-4 w-4" />
              </div>

              <h2 className="text-sm font-semibold">
                {isPickup ? "Pickup" : "Delivery"}
              </h2>
            </div>

            <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-700">
              {order.delivery_method || "Not specified"}
            </span>
          </section>
        </div>

        {/* Order Summary */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <ShoppingBag className="h-4 w-4" />
              </div>

              <h2 className="text-sm font-semibold">
                Order summary
              </h2>
            </div>

            <span className="text-xs font-medium text-slate-400">
              {order.items.reduce(
                (sum, item) => sum + item.quantity,
                0
              )}{" "}
              {order.items.reduce(
                (sum, item) => sum + item.quantity,
                0
              ) === 1
                ? "item"
                : "items"}
            </span>
          </div>

          <ul className="divide-y divide-slate-100">
            {order.items.map((item, index) => (
              <li
                key={index}
                className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-lg bg-slate-100 px-1.5 text-xs font-semibold tabular-nums text-slate-700">
                    {item.quantity}×
                  </span>

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {item.product_name}
                    </p>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      {item.size_name && (
                        <span>{item.size_name}</span>
                      )}

                      {item.size_name && <span>•</span>}

                      <span className="tabular-nums">
                        {money(item.unit_price)} each
                      </span>
                    </div>
                  </div>
                </div>

                <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                  {money(item.subtotal)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-5 space-y-2 border-t border-dashed border-slate-200 pt-4 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>

              <span className="tabular-nums text-slate-700">
                {money(order.subtotal)}
              </span>
            </div>

            <div className="flex justify-between text-slate-500">
              <span>Delivery fee</span>

              <span className="tabular-nums text-slate-700">
                {order.delivery_fee === 0
                  ? "Free"
                  : money(order.delivery_fee)}
              </span>
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
              <span className="text-sm font-semibold text-slate-900">
                Total
              </span>

              <span className="text-lg font-bold tracking-tight tabular-nums text-slate-900">
                {money(order.total)}
              </span>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-col items-center justify-center gap-2 py-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] text-slate-500 ring-1 ring-slate-200/80">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />

              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>

            {lastUpdated
              ? `Live updates · Last checked ${lastUpdated.toLocaleTimeString(
                  "en-PH"
                )}`
              : "Connecting to live updates..."}
          </div>

          <p className="mt-1 text-xs text-slate-400">
            Powered by MineYu
          </p>
        </footer>
      </div>
    </main>
  );
}

export default OrderTracking;

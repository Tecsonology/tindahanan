import type { Store } from "./types";
import { Verified, MapPin, ArrowRight } from "lucide-react";

interface StoreHeroProps {
  store: Store;
  onViewMenu: () => void;
}

type TemplateHeroStyle = {
  isLight: boolean;
  eyebrow: string;
  ctaLabel: string;
  shellClass: string;
  badgeClass: string;
  cardClass: string;
  headingClass: string;
  mutedClass: string;
  subtleClass: string;
  dividerClass: string;
  ctaClass: string;
};

const TEMPLATE_HERO_STYLES: Record<string, TemplateHeroStyle> = {
  bistro: {
    isLight: false,
    eyebrow: "Welcome to",
    ctaLabel: "Explore Menu",
    shellClass: "bg-[#11130f] text-[#f8f7f2]",
    badgeClass:
      "border-white/20 bg-black/55 text-white",
    cardClass:
      "border-white/15 bg-[#181b15]/85 shadow-[0_28px_80px_rgba(0,0,0,0.45)]",
    headingClass: "font-display font-black tracking-tight text-white",
    mutedClass: "text-stone-200",
    subtleClass: "text-stone-400",
    dividerClass: "bg-white/15",
    ctaClass: "text-white border border-white/20",
  },
  boutique: {
    isLight: true,
    eyebrow: "A Considered Collection",
    ctaLabel: "Enter Storefront",
    shellClass: "bg-[#f7f3ed] text-[#28231f]",
    badgeClass:
      "border-[#d8cec0] bg-[#fbf8f3]/95 text-[#28231f]",
    cardClass:
      "border-[#e2d8ca] bg-[#fbf8f3]/92 shadow-[0_24px_70px_rgba(40,35,31,0.12)]",
    headingClass: "font-serif font-medium tracking-[-0.04em] text-[#28231f]",
    mutedClass: "text-[#574d44]",
    subtleClass: "text-[#786d61]",
    dividerClass: "bg-[#d8cec0]",
    ctaClass: "text-white",
  },
  beauty: {
    isLight: true,
    eyebrow: "Everyday Ritual",
    ctaLabel: "Shop Favorites",
    shellClass: "bg-[#fff7fa] text-[#482f3d]",
    badgeClass:
      "border-[#ebd2df] bg-white/95 text-[#482f3d]",
    cardClass:
      "border-[#f0dce6] bg-white/90 rounded-[2.25rem] shadow-[0_24px_70px_rgba(128,65,96,0.14)]",
    headingClass: "font-serif font-medium tracking-[-0.035em] text-[#3a2030]",
    mutedClass: "text-[#6b4f60]",
    subtleClass: "text-[#8b6f80]",
    dividerClass: "bg-[#ebd2df]",
    ctaClass: "text-white",
  },
  tech: {
    isLight: false,
    eyebrow: "Official Storefront",
    ctaLabel: "Browse Gear",
    shellClass: "bg-[#080e19] text-[#f4f7ff]",
    badgeClass:
      "border-cyan-400/30 bg-[#0d182b]/90 text-cyan-100",
    cardClass:
      "border-[#283c58] bg-[#0d1626]/90 rounded-3xl shadow-[0_28px_80px_rgba(0,0,0,0.55)]",
    headingClass: "font-display font-black uppercase tracking-tight text-white",
    mutedClass: "text-slate-200",
    subtleClass: "text-slate-400",
    dividerClass: "bg-[#283c58]",
    ctaClass: "text-white border border-cyan-300/25",
  },
  market: {
    isLight: true,
    eyebrow: "Fresh • Local • Daily",
    ctaLabel: "Start Shopping",
    shellClass: "bg-[#f1f7ed] text-[#183a25]",
    badgeClass:
      "border-[#cce0c2] bg-white/95 text-[#183a25]",
    cardClass:
      "border-[#d5e6cc] bg-white/92 rounded-[2rem] shadow-[0_24px_70px_rgba(24,58,37,0.12)]",
    headingClass: "font-display font-black tracking-tight text-[#183a25]",
    mutedClass: "text-[#355a43]",
    subtleClass: "text-[#587864]",
    dividerClass: "bg-[#cce0c2]",
    ctaClass: "text-white",
  },
  living: {
    isLight: true,
    eyebrow: "The Art of Living Well",
    ctaLabel: "Explore Edit",
    shellClass: "bg-[#f2ede5] text-[#3c332a]",
    badgeClass:
      "border-[#d9cebe] bg-[#f8f4ed]/95 text-[#3c332a]",
    cardClass:
      "border-[#dfd5c6] bg-[#f8f4ed]/92 rounded-2xl shadow-[0_24px_70px_rgba(60,51,42,0.12)]",
    headingClass: "font-serif font-medium tracking-[-0.04em] text-[#3c332a]",
    mutedClass: "text-[#5d5146]",
    subtleClass: "text-[#7d7063]",
    dividerClass: "bg-[#d9cebe]",
    ctaClass: "text-white",
  },
};

function StoreHero({ store, onViewMenu }: StoreHeroProps) {
  const brandColor = store.color || "#0d4d2e";
  const template = store.storefrontTemplate ?? "bistro";
  const style = TEMPLATE_HERO_STYLES[template] ?? TEMPLATE_HERO_STYLES.bistro;

  const statusConfig = {
    active: {
      label: "Open for Orders",
      dotClass: "bg-emerald-500",
      ping: true,
    },
    paused: {
      label: "Temporarily Paused",
      dotClass: "bg-amber-500",
      ping: false,
    },
    closed: {
      label: "Closed",
      dotClass: "bg-rose-500",
      ping: false,
    },
  } as const;

  const status =
    statusConfig[store.status as keyof typeof statusConfig] ??
    statusConfig.closed;

  const location = [store.barangay, store.city].filter(Boolean).join(", ");
  const visibleCount = store.products.filter((p) => p.status !== "hidden").length;

  return (
    <main
      className={`relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden ${style.shellClass} ${
        style.isLight
          ? "selection:bg-stone-900 selection:text-white"
          : "selection:bg-white/20 selection:text-white"
      }`}
    >
      {/* Background Layer (fast, GPU-light) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {store.coverImage ? (
          <img
            src={store.coverImage}
            alt=""
            decoding="async"
            fetchPriority="high"
            className={`h-full w-full object-cover object-center ${
              style.isLight ? "opacity-25 saturate-90" : "opacity-45"
            }`}
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background: style.isLight
                ? `radial-gradient(circle at 50% 25%, ${brandColor}24 0%, transparent 65%)`
                : `radial-gradient(circle at 50% 30%, ${brandColor}66 0%, #141712 60%, #090b08 100%)`,
            }}
          />
        )}

        <div
          className={
            style.isLight
              ? "absolute inset-0 bg-gradient-to-b from-white/55 via-white/30 to-white/75"
              : "absolute inset-0 bg-gradient-to-b from-black/65 via-black/35 to-black/85"
          }
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-6 sm:px-8 sm:pt-8">
        <div
          className={`hidden text-[11px] font-semibold uppercase tracking-[0.25em] sm:block ${style.subtleClass}`}
        >
          {store.city || "Storefront"}
        </div>

        <span
          className={`ml-auto inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-md ${style.badgeClass}`}
        >
          <span className="relative flex h-2 w-2">
            {status.ping && (
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full ${status.dotClass} opacity-75`}
              />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${status.dotClass}`}
            />
          </span>
          {status.label}
        </span>
      </header>

      {/* Center Hero Card */}
      <section className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-10 text-center sm:px-6">
        <div
          className={`w-full rounded-3xl border px-6 py-10 backdrop-blur-xl sm:px-12 sm:py-14 ${style.cardClass}`}
        >
          {store.logo && (
            <div className="mx-auto mb-6 flex w-fit items-center justify-center rounded-[1.75rem] border border-black/10 bg-white p-1.5 shadow-md dark:border-white/15">
              <img
                src={store.logo}
                alt={`${store.name} logo`}
                decoding="async"
                fetchPriority="high"
                className="h-20 w-20 rounded-[1.35rem] object-cover sm:h-24 sm:w-24"
              />
            </div>
          )}

          <p
            className={`text-[11px] font-bold uppercase tracking-[0.3em] ${style.subtleClass}`}
          >
            {style.eyebrow}
          </p>

          <h1
            className={`mx-auto mt-3 max-w-2xl text-balance text-4xl sm:text-6xl ${style.headingClass}`}
          >
            {store.name}
          </h1>

          {store.tagline && (
            <p
              className={`mx-auto mt-4 max-w-xl text-pretty text-sm leading-relaxed sm:text-lg ${style.mutedClass}`}
            >
              {store.tagline}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {location && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium ${style.badgeClass}`}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span>{location}</span>
              </span>
            )}

            {visibleCount > 0 && (
              <span
                className={`inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-semibold ${style.badgeClass}`}
              >
                {visibleCount} {visibleCount === 1 ? "item" : "items"}
              </span>
            )}
          </div>

          <div className="mt-8 flex flex-col items-center">
            <button
              type="button"
              onClick={onViewMenu}
              style={{ backgroundColor: brandColor }}
              className={`group inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-full px-8 py-4 text-xs font-extrabold uppercase tracking-[0.2em] shadow-lg transition duration-200 hover:brightness-110 active:scale-[0.98] sm:w-auto sm:px-10 sm:text-sm ${style.ctaClass}`}
            >
              <span>{style.ctaLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>

            <p className={`mt-3.5 text-xs ${style.subtleClass}`}>
              Discover what {store.name} has to offer
            </p>
          </div>
        </div>
      </section>

      {/* Bottom Branding */}
      <footer className="relative z-10 w-full px-5 pb-6 text-center sm:pb-7">
        <div className={`mx-auto mb-3 h-px w-12 ${style.dividerClass}`} />
        <p
          className={`inline-flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] ${style.subtleClass}`}
        >
          <span>Powered and</span>
          <Verified className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
          <span>Verified by Mineyu</span>
        </p>
      </footer>
    </main>
  );
}

export default StoreHero;

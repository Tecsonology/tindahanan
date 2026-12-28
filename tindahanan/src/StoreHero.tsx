import type { Store } from "./types";
import { Verified } from "lucide-react";

interface StoreHeroProps {
  store: Store;
  onViewMenu: () => void;
}

function StoreHero({ store, onViewMenu }: StoreHeroProps) {
  const brandColor = store.color || "#0d4d2e";

  const statusConfig = {
    active: {
      label: "Open for Orders",
      dotClass: "bg-emerald-400",
      ping: true,
    },
    paused: {
      label: "Temporarily Paused",
      dotClass: "bg-amber-400",
      ping: false,
    },
    closed: {
      label: "Closed",
      dotClass: "bg-rose-400",
      ping: false,
    },
  } as const;

  const status =
    statusConfig[store.status as keyof typeof statusConfig] ??
    statusConfig.closed;

  const location = [store.barangay, store.city].filter(Boolean).join(", ");

  return (
    <main className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-stone-950 text-white selection:bg-white/20 selection:text-white">
      {/* Background Layer */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {store.coverImage ? (
          <img
            src={store.coverImage}
            alt=""
            className="h-full w-full scale-105 object-cover object-center transition-transform duration-1000 ease-out"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${brandColor} 0%, #1c1917 55%, #0c0a09 100%)`,
            }}
          />
        )}

        {/* Ambient brand glow */}
        <div
          className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-[120px] sm:h-[42rem] sm:w-[42rem]"
          style={{ backgroundColor: brandColor }}
        />

        {/* Centered blurred logo watermark (only when no cover image) */}
        {!store.coverImage && store.logo && (
          <div className="absolute inset-0 flex items-center justify-center">
            <img
              src={store.logo}
              alt=""
              className="h-[60%] w-[60%] max-w-xl object-contain opacity-20 blur-3xl sm:h-[70%] sm:w-[70%]"
            />
          </div>
        )}

        {/* Layered vignette for crisp readability */}
        <div className="absolute inset-0 bg-stone-950/45" />
        <div className="absolute inset-0 bg-gradient-to-b from-stone-950/70 via-stone-950/25 to-stone-950/90" />
      </div>

      {/* Top Bar: Status Badge */}
      <header className="relative z-10 flex w-full items-center justify-between px-5 pt-6 sm:px-8 sm:pt-8 md:px-12">
        <div className="hidden text-[11px] font-medium uppercase tracking-[0.25em] text-white/50 sm:block">
          {store.city || "Storefront"}
        </div>

        <span className="ml-auto inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-stone-950/50 px-3.5 py-1.5 text-xs font-medium tracking-wide text-white/95 shadow-lg backdrop-blur-md">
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

      {/* Center Hero Content */}
      <section className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-12 text-center sm:px-8 md:py-16">
        {/* Store Logo */}
        {store.logo && (
          <div className="mb-7 rounded-[2rem] border border-white/20 bg-white/10 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-md sm:mb-8">
            <div className="h-20 w-20 overflow-hidden rounded-[1.55rem] bg-stone-900 sm:h-24 sm:w-24 md:h-28 md:w-28">
              <img
                src={store.logo}
                alt={`${store.name} logo`}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}

        {/* Eyebrow */}
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-white/65 sm:mb-4 sm:text-xs">
          Welcome to
        </p>

        {/* Store Name */}
        <h1 className="max-w-3xl text-balance text-4xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] sm:text-6xl md:text-7xl">
          {store.name}
        </h1>

        {/* Tagline */}
        {store.tagline && (
          <p className="mt-4 max-w-xl text-pretty text-sm font-light leading-relaxed text-white/80 sm:mt-6 sm:text-lg md:text-xl">
            {store.tagline}
          </p>
        )}

        {/* Location */}
        {location && (
          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs text-white/75 backdrop-blur-sm sm:mt-6 sm:text-sm">
            <svg
              className="h-3.5 w-3.5 shrink-0 text-white/60"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{location}</span>
          </div>
        )}

        {/* Primary CTA */}
        <div className="mt-9 flex w-full max-w-xs flex-col items-center sm:mt-11 sm:w-auto sm:max-w-none">
          <button
            type="button"
            onClick={onViewMenu}
            className="group relative inline-flex w-full items-center justify-center gap-3 overflow-hidden rounded-full bg-white px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] text-stone-950 shadow-[0_12px_40px_rgba(0,0,0,0.35)] transition-all duration-300 hover:scale-[1.03] hover:bg-stone-100 hover:shadow-[0_16px_48px_rgba(255,255,255,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-stone-950 active:scale-[0.98] sm:w-auto sm:px-10 sm:text-sm"
          >
            <span>View Menu</span>
            <svg
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>

          <p className="mt-4 text-xs tracking-wide text-white/45">
            Discover what {store.name} has to offer
          </p>
        </div>
      </section>

      {/* Bottom Branding */}
            {/* Bottom Branding */}
      <footer className="relative z-10 w-full px-5 pb-5 text-center sm:pb-7">
        <div className="mx-auto mb-3 h-px w-12 bg-white/15" />
        <p className="inline-flex items-center justify-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.3em] text-white/40">
          <span>Powered and</span>
          <Verified className="h-3.5 w-3.5 shrink-0 text-emerald-400/80" />
          <span>Verified by Mineyu</span>
        </p>
      </footer>

    </main>
  );
}

export default StoreHero;

import { useState, useMemo } from "react"
import { Link } from "react-router"
import { stores } from "./Client"
import type { Store } from "./types"

function HomePage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCity, setSelectedCity] = useState("All")

  // Extract unique cities from active stores for quick discovery


  // Filter & sort featured stores first


  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 selection:bg-emerald-200">
      {/* 1. NAVBAR */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
              <img src="/productlogo.png" alt="" className="w-10 h-10" />
            <div className="leading-none">
              <span className="font-black text-xl tracking-tight text-emerald-950">
                tindahanan
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                Tinda + Tahanan
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-stone-600">
            <a href="#shops" className="hover:text-emerald-900 transition">
              Explore Shops
            </a>
            <a href="#how-it-works" className="hover:text-emerald-900 transition">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-emerald-900 transition">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="#shops"
              className="hidden sm:inline-flex text-xs font-bold px-3.5 py-2 rounded-xl text-stone-700 hover:bg-stone-100 transition"
            >
              Browse Stores
            </a>
            <a
              href="#pricing"
              className="text-xs sm:text-sm font-bold px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white shadow-sm transition"
            >
              Create Your Shop
            </a>
          </div>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-stone-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-bold">
              <span>🇵🇭 Built for Pinoy Home Sellers & Local Shops</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08]">
              Ang sarili mong online tindahan—
              <span className="text-amber-400">diretso sa Messenger.</span>
            </h1>

            <p className="text-base sm:text-lg text-emerald-100/90 max-w-xl leading-relaxed">
              No more “HM po?” replies one by one. Give your customers a clean
              menu link where they can pick items, choose Grab/Lalamove or
              pickup, and send a complete order slip straight to your inbox.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#pricing"
                className="px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-sm sm:text-base shadow-lg transition"
              >
                Start Your Tindahanan →
              </a>
              <a
                href="#shops"
                className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm sm:text-base transition"
              >
                See Live Shops
              </a>
            </div>

            {/* Trust Stats */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 max-w-md text-xs sm:text-sm">
              <div>
                <p className="font-black text-xl text-white">0%</p>
                <p className="text-emerald-200/80">Commission per order</p>
              </div>
              <div>
                <p className="font-black text-xl text-white">5 mins</p>
                <p className="text-emerald-200/80">Store setup time</p>
              </div>
              <div>
                <p className="font-black text-xl text-white">GCash & COD</p>
                <p className="text-emerald-200/80">Direct to seller</p>
              </div>
            </div>
          </div>

          {/* Visual Mockup Card */}
          <div className="lg:col-span-5">
            <div className="bg-white text-stone-900 rounded-3xl p-5 shadow-2xl border border-white/20 max-w-md mx-auto">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-900 text-white font-bold flex items-center justify-center">
                    TL
                  </div>
                  <div>
                    <p className="font-extrabold text-sm">
                      TeaLuxe Milk Tea House
                    </p>
                    <p className="text-[11px] text-stone-500">
                      tindahanan.ph/tealuxe
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Open
                </span>
              </div>

              {/* Sample Order Slip Preview */}
              <div className="mt-4 bg-stone-50 rounded-2xl p-4 font-mono text-xs space-y-2 border border-stone-200/80">
                <p className="font-bold text-emerald-900">
                  🛒 NEW ORDER — TEALUXE
                </p>
                <p className="text-stone-600">
                  1. 2x Classic Milk Tea — ₱198
                  <br />
                  <span className="text-stone-400">   Note: 50% sugar, extra pearls</span>
                </p>
                <p className="text-stone-600">2. 1x Cheesy Fries — ₱85</p>
                <div className="border-t border-dashed border-stone-300 pt-2 flex justify-between font-bold text-stone-900">
                  <span>TOTAL (GCash • Grab)</span>
                  <span>₱283</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-stone-500">
                <span>Sent automatically via Messenger</span>
                <span className="font-bold text-emerald-800">⚡ Instant</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED & LIVE STORES DIRECTORY */}
      <section id="shops" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              Local Marketplace
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
              Mga Tindahanan sa Area Mo
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Support neighborhood kitchens, milk tea shops, and home businesses.
            </p>
          </div>

          {/* Search & City Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search store or food..."
              className="bg-white border border-stone-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
     
          </div>
        </div>

      </section>

      {/* 4. HOW IT WORKS */}
      <section
        id="how-it-works"
        className="bg-white border-y border-stone-200/80 py-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              Simple & Fast
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
              Paano Gumagana ang Tindahanan?
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "I-set up ang Menu Mo",
                desc: "Add your products, prices, GCash details, and delivery options (Pickup, Grab, Lalamove, or own rider).",
              },
              {
                step: "02",
                title: "I-share ang Custom Link",
                desc: "Put your tindahanan.ph/yourshop link on your Facebook Page, Instagram bio, TikTok, or Viber group.",
              },
              {
                step: "03",
                title: "Tanggapin ang Order sa Messenger",
                desc: "Buyers build their cart and send an itemized order summary straight to your Messenger—ready to confirm.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-2xl bg-stone-50 border border-stone-200/70"
              >
                <span className="inline-block font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-900 text-amber-300 mb-3">
                  STEP {item.step}
                </span>
                <h3 className="font-extrabold text-lg text-stone-900">
                  {item.title}
                </h3>
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PRICING PLANS (Matches Store["plan"]: "starter" | "pro") */}
      <section id="pricing" className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
            Abot-Kayang Presyo
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
            Walang Bawas sa Kita Mo
          </h2>
          <p className="text-sm text-stone-600 mt-2">
            Flat monthly rate. Keep 100% of every sale—whether 10 orders or
            1,000 orders a month.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Starter Plan */}
          <div className="bg-white rounded-3xl p-7 border border-stone-200 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
                Starter Plan
              </span>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-4xl font-black text-stone-900">₱299</span>
                <span className="text-sm text-stone-500">/ month</span>
              </div>
              <p className="text-xs text-stone-500 mt-1">
                Ideal for home bakers, milk tea stalls & weekend sellers.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-stone-700">
                <li>✓ Custom link (tindahanan.ph/yourname)</li>
                <li>✓ Unlimited products & categories</li>
                <li>✓ Direct Messenger order generator</li>
                <li>✓ GCash, Maya, Bank & COD display</li>
                <li>✓ Custom brand color & logo</li>
              </ul>
            </div>

            <a
              href="https://m.me/tindahanan"
              target="_blank"
              rel="noreferrer"
              className="mt-8 block text-center w-full py-3 rounded-xl font-bold text-sm border-2 border-emerald-900 text-emerald-900 hover:bg-emerald-50 transition"
            >
              Get Starter Plan
            </a>
          </div>

          {/* Pro Plan */}
          <div className="bg-emerald-950 text-white rounded-3xl p-7 shadow-xl relative flex flex-col justify-between">
            <span className="absolute top-5 right-5 bg-amber-400 text-emerald-950 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full">
              Most Popular
            </span>

            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Pro Plan
              </span>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-4xl font-black">₱499</span>
                <span className="text-sm text-emerald-200/80">/ month</span>
              </div>
              <p className="text-xs text-emerald-200/80 mt-1">
                For growing food businesses running promos & daily deliveries.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-emerald-100">
                <li>✓ Everything in Starter</li>
                <li>✓ Featured placement on Tindahanan homepage</li>
                <li>✓ Promo banners & voucher codes</li>
                <li>✓ Multi-channel checkout (Messenger + WhatsApp)</li>
                <li>✓ Priority setup & menu upload assistance</li>
              </ul>
            </div>

            <a
              href="https://m.me/tindahanan"
              target="_blank"
              rel="noreferrer"
              className="mt-8 block text-center w-full py-3 rounded-xl font-extrabold text-sm bg-amber-400 hover:bg-amber-300 text-emerald-950 transition"
            >
              Get Pro Plan →
            </a>
          </div>
        </div>
      </section>

      {/* 6. FOOTER */}
      <footer className="border-t border-stone-200 bg-white py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-2">
            <span className="font-black text-base text-emerald-950">
              tindahanan
            </span>
            <span>• Ang Online Tindahan ng Bawat Tahanan.</span>
          </div>
          <p>© {new Date().getFullYear()} Tindahanan Philippines. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

export default HomePage

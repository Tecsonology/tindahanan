import { useState } from "react"
import { Link } from "react-router"
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Layers3,
  Menu,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react"
import herobg from "./../public/herobg1.png"

interface FaqItem {
  question: string
  answer: string
}

const FEATURES = [
  {
    number: "01",
    icon: Store,
    title: "Your own digital storefront",
    description:
      "Give your business a dedicated online space where customers can discover your products, browse your catalog, and place orders.",
  },
  {
    number: "02",
    icon: Package,
    title: "Product and category management",
    description:
      "Keep your catalog organized. Add products, descriptions, photos, prices, sizes, and categories.",
  },
  {
    number: "03",
    icon: ClipboardList,
    title: "Order management",
    description:
      "Receive customer orders in one dashboard. Review order details, monitor progress, and update order statuses.",
  },
  {
    number: "04",
    icon: Layers3,
    title: "Multiple store management",
    description:
      "Manage separate storefronts under one account. Keep products, orders, and store information organized independently.",
  },
  {
    number: "05",
    icon: MessageCircle,
    title: "Messenger integration",
    description:
      "Connect your Facebook Page and manage customer conversations through your MineYu workspace.",
  },
  {
    number: "06",
    icon: BarChart3,
    title: "Business analytics",
    description:
      "Get a clearer picture of your store's activity through your dashboard and available analytics tools.",
  },
]

const STEPS = [
  {
    number: "01",
    title: "Create your account and store",
    description:
      "Get started with your MineYu account and set up your business profile.",
  },
  {
    number: "02",
    title: "Build your product catalog",
    description:
      "Add your products, categories, prices, photos, and available options.",
  },
  {
    number: "03",
    title: "Publish and share your store",
    description:
      "Share your unique store link with customers so they can browse your products.",
  },
  {
    number: "04",
    title: "Receive and manage orders",
    description:
      "Monitor incoming orders, update their status, and manage your store from one workspace.",
  },
]

const CUSTOMER_JOURNEY = [
  "Browse your products and categories.",
  "View product details, prices, and available options.",
  "Add items to their shopping cart.",
  "Choose available delivery or pickup options.",
  "Select the payment methods offered by your store.",
  "Submit an order and track its progress.",
]

const INDUSTRIES = [
  {
    icon: Wallet,
    title: "Food and beverage",
    description: "Restaurants, cafés, home kitchens, and food sellers.",
  },
  {
    icon: ShoppingBag,
    title: "Fashion and apparel",
    description: "Clothing stores, boutiques, and accessories sellers.",
  },
  {
    icon: Sparkles,
    title: "Beauty and personal care",
    description: "Beauty shops, skincare sellers, and personal care businesses.",
  },
  {
    icon: Store,
    title: "Retail and other shops",
    description: "Electronics, home goods, gifts, and general merchandise.",
  },
]

const PRICING_TIERS = [
  {
    name: "Free",
    badge: "Essentials",
    description: "Start with the essentials and explore MineYu.",
    highlights: [
      "Digital storefront & shareable link",
      "Catalog & order dashboard",
      "Configured per subscription plan",
    ],
    featured: false,
  },
  {
    name: "Starter",
    badge: "Most popular",
    description: "Get more room to organize and manage your business.",
    highlights: [
      "Expanded catalog & order capacity",
      "Messenger & checkout workflows",
      "Configured per subscription plan",
    ],
    featured: true,
  },
  {
    name: "Pro",
    badge: "Multi-store",
    description: "Support a growing operation with additional store capacity.",
    highlights: [
      "Multi-store workspaces",
      "Business analytics & reporting",
      "Configured per subscription plan",
    ],
    featured: false,
  },
]

const FAQS: FaqItem[] = [
  {
    question: "What is MineYu?",
    answer:
      "MineYu is an online store and business management platform that helps businesses create digital storefronts, organize products, receive customer orders, and manage store operations.",
  },
  {
    question: "Do I need technical knowledge to use MineYu?",
    answer:
      "No. MineYu is designed to make setting up and managing your digital store straightforward.",
  },
  {
    question: "Can I manage multiple stores?",
    answer:
      "Yes. Your account can manage multiple stores depending on your subscription plan.",
  },
  {
    question: "Can customers order directly from my store?",
    answer:
      "Yes. Customers can browse your public storefront, add products to their cart, and submit orders.",
  },
  {
    question: "Can I connect Facebook Messenger?",
    answer:
      "Yes. MineYu supports connecting a Facebook Page to its Messenger integration for customer conversations.",
  },
  {
    question: "Can I accept GCash payments?",
    answer:
      "MineYu supports GCash through its PayMongo integration when the store has a valid connected payment account.",
  },
  {
    question: "Can I use MineYu for businesses other than food?",
    answer:
      "Yes. MineYu supports different business industries, including fashion, beauty, electronics, home and living, and general retail.",
  },
]

const VALUE_STRIP = [
  "Digital storefront",
  "Product management",
  "Order management",
  "Multiple store workspaces",
  "Customer-friendly checkout",
]

const PREMIUM_CANVAS_STYLE = {
  backgroundColor: "#0c1b15",
  backgroundImage: [
    "radial-gradient(ellipse 80% 55% at 15% -5%, rgba(62, 168, 122, 0.28), transparent 60%)",
    "radial-gradient(ellipse 65% 50% at 88% 12%, rgba(227, 201, 159, 0.16), transparent 58%)",
    "radial-gradient(ellipse 70% 60% at 50% 105%, rgba(23, 75, 56, 0.45), transparent 65%)",
  ].join(", "),
} as const

const EDITORIAL_SURFACE_STYLE = {
  backgroundColor: "#f7f4ec",
  backgroundImage: [
    "radial-gradient(circle at 12% 18%, rgba(23, 75, 56, 0.06), transparent 42%)",
    "radial-gradient(circle at 90% 82%, rgba(227, 201, 159, 0.22), transparent 48%)",
  ].join(", "),
} as const

function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  return (
    <div
      style={EDITORIAL_SURFACE_STYLE}
      className="min-h-screen overflow-x-clip text-stone-900 selection:bg-emerald-200"
    >
      {/* 1. NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-stone-900/10 bg-[#0c1b15]/88 text-white backdrop-blur-xl">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src="/official-logo.webp"
              alt="MineYu logo"
              className="h-9 w-9 object-contain"
            />
            <span className="text-[22px] font-black tracking-[-0.06em] text-white">
              MineYu
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-[13px] font-semibold text-stone-300 lg:flex"
          >
            <a href="#top" className="transition hover:text-[#e3c99f]">
              Home
            </a>
            <a href="#features" className="transition hover:text-[#e3c99f]">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-[#e3c99f]">
              How It Works
            </a>
            <a
              href="#for-businesses"
              className="transition hover:text-[#e3c99f]"
            >
              Who It&apos;s For
            </a>
            <a href="#pricing" className="transition hover:text-[#e3c99f]">
              Pricing
            </a>
            <a href="#faq" className="transition hover:text-[#e3c99f]">
              FAQ
            </a>
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 md:flex">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-stone-200 transition hover:bg-white/10"
            >
              Log in
            </Link>
            <Link
              to="/createStore"
              className="inline-flex items-center gap-2 rounded-xl bg-[#e3c99f] px-5 py-2.5 text-sm font-extrabold text-[#0d241b] shadow-sm transition hover:bg-[#f0dcb9]"
            >
              Get Started <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-xl border border-white/15 bg-white/10 p-2.5 text-white md:hidden"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#0c1b15] px-5 py-4 md:hidden">
            <nav className="flex flex-col gap-1 text-sm font-semibold text-stone-200">
              <a
                href="#top"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-white/10"
              >
                Home
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-white/10"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-white/10"
              >
                How It Works
              </a>
              <a
                href="#for-businesses"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-white/10"
              >
                Who It&apos;s For
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-white/10"
              >
                Pricing
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 hover:bg-white/10"
              >
                FAQ
              </a>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-center font-bold text-white"
                >
                  Log in
                </Link>
                <Link
                  to="/createStore"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-[#e3c99f] px-4 py-3 text-center font-extrabold text-[#0d241b]"
                >
                  Get Started
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="top">
        {/* 2. HERO SECTION — Obsidian Forest Backdrop + Framed Visual */}
        <section
          style={PREMIUM_CANVAS_STYLE}
          className="relative overflow-hidden border-b border-emerald-950/40 pb-16 pt-10 text-white sm:pb-24 sm:pt-14"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_75%_65%_at_65%_35%,#000_25%,transparent_100%)]"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e3c99f]/30 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#e3c99f] backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                MineYu Digital Storefront
              </div>

              <h1 className="max-w-2xl text-[clamp(2.6rem,5.5vw,4.9rem)] font-semibold leading-[1.02] tracking-[-0.055em] text-white">
                Your business.
                <br />
                Your store.
                <br />
                <span className="font-serif font-medium italic text-[#e3c99f]">
                  Your way.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-stone-300 sm:text-lg">
                Bring your business online with a digital storefront built to
                make selling and managing orders simpler. Showcase your
                products, connect with customers, and keep your store operations
                organized — all in one place.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/createStore"
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#e3c99f] px-7 py-4 text-sm font-extrabold text-[#0d241b] shadow-xl shadow-black/30 transition hover:-translate-y-0.5 hover:bg-[#f0dcb9]"
                >
                  Create Your Store <ArrowRight size={17} />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/[0.06] px-7 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:border-white/35 hover:bg-white/[0.12]"
                >
                  Explore Features <ChevronRight size={17} />
                </a>
              </div>

              <ul className="mt-8 grid gap-2.5 border-t border-white/12 pt-5 text-xs font-semibold text-stone-300 sm:grid-cols-3 sm:text-[13px]">
                <li className="flex items-center gap-2">
                  <Check size={15} className="shrink-0 text-[#e3c99f]" />
                  <span>Your own shareable store link</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="shrink-0 text-[#e3c99f]" />
                  <span>Products and orders in one dashboard</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="shrink-0 text-[#e3c99f]" />
                  <span>Manage multiple stores from one account</span>
                </li>
              </ul>
            </div>

            {/* Hero Visual Showcase */}
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[2.6rem] bg-gradient-to-tr from-emerald-500/20 via-[#e3c99f]/15 to-transparent blur-2xl"
              />
              <div className="relative overflow-hidden rounded-[2.1rem] border border-white/15 bg-white/[0.06] p-2.5 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.65)] backdrop-blur-xl">
                <div className="relative overflow-hidden rounded-[1.6rem] bg-[#10261d]">
                  <img
                    src="/visual1.png"
                    alt="MineYu storefront and dashboard visual showcase"
                    onError={(e) => {
                      e.currentTarget.src = herobg
                    }}
                    className="h-72 w-full object-cover object-center sm:h-[420px]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091510]/85 via-[#091510]/15 to-transparent" />
                  <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3 sm:inset-x-5 sm:bottom-5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3c99f]/35 bg-[#0c1b15]/80 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#e3c99f] backdrop-blur-md">
                        <Store size={12} />
                        Storefront &amp; Workspace
                      </span>
                      <p className="mt-2 text-sm font-bold text-white sm:text-base">
                        mineyu.app/t/your-store
                      </p>
                    </div>
                    <span className="rounded-xl bg-[#e3c99f] px-3 py-1.5 text-[11px] font-extrabold text-[#0d241b]">
                      Unified Orders
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. TRUST / VALUE PROPOSITION STRIP */}
        <section className="border-b border-stone-200/80 bg-white/90 py-5 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#174b38]">
              Everything your store needs to get started.
            </p>
            <div className="flex flex-wrap gap-2">
              {VALUE_STRIP.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200/90 bg-[#faf9f6] px-3.5 py-1.5 text-xs font-semibold text-stone-700"
                >
                  <Check size={13} className="text-[#28634b]" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 4. ABOUT MINEYU */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="rounded-[2.2rem] border border-stone-200/90 bg-white/95 p-7 shadow-[0_20px_60px_-35px_rgba(12,27,21,0.18)] sm:p-10 lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-12">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                  About MineYu
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-stone-950 sm:text-4xl">
                  A better way to bring your business online.
                </h2>
                <p className="mt-4 text-sm leading-7 text-stone-600 sm:text-base">
                  Running a business means keeping track of products, customers,
                  and orders every day. MineYu brings these essentials together
                  in one organized workspace so you can spend less time managing
                  scattered information and more time growing your business.
                </p>
                <p className="mt-3 text-sm leading-7 text-stone-600 sm:text-base">
                  Whether you&apos;re starting small or managing multiple stores,
                  MineYu gives you the tools to build and manage your online
                  presence.
                </p>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-3.5 lg:mt-0">
                <div className="rounded-2xl border border-stone-200/80 bg-[#faf8f3] p-5">
                  <Smartphone size={20} className="text-[#174b38]" />
                  <p className="mt-3 text-sm font-extrabold text-stone-900">
                    Shareable link
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Ready for social bios and chats
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200/80 bg-[#faf8f3] p-5">
                  <ClipboardList size={20} className="text-[#174b38]" />
                  <p className="mt-3 text-sm font-extrabold text-stone-900">
                    Live order queue
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Status updates in one view
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200/80 bg-[#faf8f3] p-5">
                  <Layers3 size={20} className="text-[#174b38]" />
                  <p className="mt-3 text-sm font-extrabold text-stone-900">
                    Multi-store ready
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Separate catalogs &amp; settings
                  </p>
                </div>
                <div className="rounded-2xl border border-stone-200/80 bg-[#faf8f3] p-5">
                  <CreditCard size={20} className="text-[#174b38]" />
                  <p className="mt-3 text-sm font-extrabold text-stone-900">
                    Flexible payments
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    GCash via PayMongo when connected
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. FEATURES SECTION */}
        <section
          id="features"
          className="scroll-mt-24 border-y border-stone-200/80 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                Features
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-stone-950 sm:text-4xl">
                Everything you need. All in one workspace.
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <article
                  key={feature.number}
                  className="group rounded-[1.7rem] border border-stone-200/80 bg-[#fcfbf8] p-7 transition duration-200 hover:-translate-y-0.5 hover:border-[#174b38]/30 hover:bg-white hover:shadow-xl hover:shadow-stone-900/5"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf0e9] text-[#20543d] transition group-hover:bg-[#174b38] group-hover:text-[#e3c99f]">
                      <feature.icon size={21} strokeWidth={1.8} />
                    </div>
                    <span className="text-xs font-extrabold tracking-[0.14em] text-stone-400">
                      {feature.number} —
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold tracking-tight text-stone-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-7 text-stone-500">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. HOW IT WORKS */}
        <section
          id="how-it-works"
          className="scroll-mt-24 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                How It Works
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-stone-950 sm:text-4xl">
                Your online store in four simple steps.
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <div
                  key={step.number}
                  className="rounded-[1.7rem] border border-stone-200/85 bg-white p-6 shadow-xs"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <span className="font-serif text-3xl italic text-[#28634b]">
                      {step.number}
                    </span>
                    {index < STEPS.length - 1 && (
                      <ArrowRight
                        size={17}
                        className="hidden text-stone-300 lg:block"
                      />
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-stone-900">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-7 text-stone-500">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. CUSTOMER EXPERIENCE SECTION */}
        <section
          style={PREMIUM_CANVAS_STYLE}
          className="relative overflow-hidden border-y border-emerald-950/40 py-20 text-white sm:py-24"
        >
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#e3c99f]">
                Customer Experience
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl">
                Make ordering easier for your customers.
              </h2>
              <p className="mt-4 text-sm leading-7 text-stone-300 sm:text-base">
                Your customers shouldn&apos;t have to struggle to find your
                products or figure out how to order.
              </p>
              <p className="mt-4 text-sm font-bold text-[#e3c99f]">
                With a MineYu storefront, customers can:
              </p>
              <ul className="mt-3 space-y-2.5">
                {CUSTOMER_JOURNEY.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-3 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-3 text-sm font-medium text-stone-100 backdrop-blur-md"
                  >
                    <Check
                      size={16}
                      className="mt-0.5 shrink-0 text-[#e3c99f]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mx-auto w-full max-w-md">
              <div className="rounded-[2.1rem] border border-white/15 bg-white/10 p-4 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-5">
                <div className="overflow-hidden rounded-[1.6rem] bg-[#faf9f6] text-stone-900">
                  <div className="bg-[#174b38] px-5 pb-6 pt-5 text-white">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#e3c99f]">
                        Storefront checkout
                      </span>
                      <span className="rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold">
                        OPEN
                      </span>
                    </div>
                    <h3 className="mt-4 font-serif text-3xl italic">
                      Your Store Name
                    </h3>
                    <p className="mt-1 text-xs text-white/75">
                      Delivery or pickup · Payment options included
                    </p>
                  </div>

                  <div className="space-y-3 p-4">
                    <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-500">
                      <Search size={14} className="text-stone-400" />
                      <span>Search products or categories...</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-white p-2.5 text-xs font-semibold text-stone-700">
                        <Truck size={15} className="text-[#28634b]" />
                        <span>Delivery / Pickup</span>
                      </div>
                      <div className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-white p-2.5 text-xs font-semibold text-stone-700">
                        <Wallet size={15} className="text-[#28634b]" />
                        <span>GCash / COD</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-[#174b38] px-4 py-3 text-white">
                      <div className="flex items-center gap-2">
                        <ShoppingBag size={15} />
                        <span className="text-xs font-bold">
                          Submit &amp; track order
                        </span>
                      </div>
                      <ArrowRight size={15} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. WHO IT'S FOR */}
        <section
          id="for-businesses"
          className="scroll-mt-24 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                Who It&apos;s For
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-stone-950 sm:text-4xl">
                One platform. Different kinds of businesses.
              </h2>
              <p className="mt-3 text-sm leading-7 text-stone-500 sm:text-base">
                MineYu is designed to support different types of businesses and
                sellers.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {INDUSTRIES.map((industry) => (
                <div
                  key={industry.title}
                  className="rounded-[1.7rem] border border-stone-200/80 bg-[#fcfbf8] p-6"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eaf0e9] text-[#20543d]">
                    <industry.icon size={20} />
                  </div>
                  <h3 className="text-base font-extrabold text-stone-900">
                    {industry.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-stone-500">
                    {industry.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. MULTIPLE STORES SECTION */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-6 rounded-[2.2rem] border border-stone-200/90 bg-white p-7 shadow-[0_20px_60px_-35px_rgba(12,27,21,0.16)] sm:p-10 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#eaf0e9] px-3 py-1 text-xs font-bold text-[#174b38]">
                  <Users size={14} />
                  Multi-store workspaces
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-[-0.035em] text-stone-950 sm:text-3xl">
                  More than one business? Keep everything organized.
                </h2>
                <p className="mt-3 text-sm leading-7 text-stone-600 sm:text-base">
                  Managing multiple businesses doesn&apos;t have to mean
                  juggling multiple accounts. MineYu lets you manage separate
                  stores from one account, with dedicated store workspaces for
                  their products, categories, and orders.
                </p>
              </div>

              <Link
                to="/dashboard/store"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#174b38] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#103b2c]"
              >
                Manage Your Stores <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* 10. PRICING SECTION */}
        <section
          id="pricing"
          className="scroll-mt-24 border-y border-stone-200/80 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                Pricing
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-stone-950 sm:text-4xl">
                Start with what you need. Grow when you&apos;re ready.
              </h2>
              <p className="mt-3 text-sm leading-7 text-stone-500 sm:text-base">
                Choose a plan that matches your business today, with the
                flexibility to expand as your operations grow.
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {PRICING_TIERS.map((tier) => (
                <article
                  key={tier.name}
                  className={`flex flex-col rounded-[1.8rem] border p-7 ${
                    tier.featured
                      ? "border-[#174b38] bg-[#fcfbf8] ring-2 ring-[#174b38]/15"
                      : "border-stone-200/80 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-extrabold text-stone-950">
                      {tier.name}
                    </h3>
                    <span className="rounded-full bg-[#eaf0e9] px-3 py-1 text-[11px] font-bold text-[#174b38]">
                      {tier.badge}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-stone-600">
                    {tier.description}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-stone-100 pt-5 text-xs font-medium text-stone-700 sm:text-sm">
                    {tier.highlights.map((line) => (
                      <li key={line} className="flex items-center gap-2">
                        <Check size={15} className="shrink-0 text-[#28634b]" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-6">
                    <Link
                      to="/createStore"
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${
                        tier.featured
                          ? "bg-[#174b38] text-white hover:bg-[#103b2c]"
                          : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
                      }`}
                    >
                      Explore Plans <ArrowRight size={15} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-stone-500">
              Display the actual prices and plan limits from your subscription
              configuration before publishing this section.
            </p>
          </div>
        </section>

        {/* 11. FAQ SECTION */}
        <section id="faq" className="scroll-mt-24 py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-5 sm:px-8">
            <div className="mb-10 text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                FAQ
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-stone-950 sm:text-4xl">
                Frequently asked questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, index) => {
                const isOpen = openFaqIndex === index
                return (
                  <div
                    key={item.question}
                    className="overflow-hidden rounded-2xl border border-stone-200/85 bg-white"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenFaqIndex((prev) => (prev === index ? null : index))
                      }
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-stone-900 transition hover:bg-stone-50 sm:px-6 sm:text-base"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-stone-500 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-stone-100 px-5 py-4 text-sm leading-7 text-stone-600 sm:px-6">
                        {item.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 12. FINAL CTA */}
        <section className="px-5 py-16 sm:px-8 sm:py-20">
          <div
            style={PREMIUM_CANVAS_STYLE}
            className="mx-auto max-w-6xl rounded-[2.2rem] border border-white/10 px-6 py-14 text-center text-white shadow-[0_28px_80px_-28px_rgba(12,27,21,0.55)] sm:px-12 sm:py-18"
          >
            <h2 className="mx-auto max-w-2xl font-serif text-3xl italic leading-tight tracking-[-0.03em] text-[#e3c99f] sm:text-5xl">
              Your business deserves its own space online.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-stone-200 sm:text-base">
              Start building your digital storefront, organize your operations,
              and make it easier for customers to order from you.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/createStore"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e3c99f] px-7 py-4 text-sm font-extrabold text-[#0d241b] transition hover:bg-[#f0dcb9]"
              >
                Create Your Store <ArrowRight size={16} />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/5 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/15"
              >
                Log In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 13. FOOTER */}
      <footer
        style={PREMIUM_CANVAS_STYLE}
        className="border-t border-white/10 text-stone-300"
      >
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 text-sm sm:px-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/icon.png"
                alt="MineYu logo"
                className="h-8 w-8 object-contain"
              />
              <span className="text-lg font-black tracking-[-0.05em] text-white">
                MineYu
              </span>
            </Link>
            <p className="mt-3 text-xs font-medium text-stone-400">
              Your business, organized.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#e3c99f]">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <a href="#features" className="hover:text-white">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-white">
                  Pricing
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-white">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#e3c99f]">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/login" className="hover:text-white">
                  Log In
                </Link>
              </li>
              <li>
                <Link to="/createStore" className="hover:text-white">
                  Get Started
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#e3c99f]">
              Legal
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/privacy-policy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-stone-400 sm:px-8">
          © 2026 MineYu. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

export default HomePage

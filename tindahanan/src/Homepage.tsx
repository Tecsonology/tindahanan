
import { Link } from "react-router"
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  ClipboardList,
  Layers3,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Package,
  Palette,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Store,
  Truck,
  Users,
  Wallet,
  X,
  ShoppingBasketIcon
} from "lucide-react"
import { useState } from "react"
import herobg from "./../public/herobg1.png"

function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const features = [
    {
      icon: Store,
      title: "Manage multiple stores",
      description:
        "Create and manage separate storefronts from one account. Keep each store's products, categories, and orders organized.",
    },
    {
      icon: Package,
      title: "Products and categories",
      description:
        "Organize your catalog, add product details, set prices and sizes, and arrange items into clear categories.",
    },
    {
      icon: Palette,
      title: "Your own digital menu",
      description:
        "Give every store a shareable public page with your branding, product photos, menu, and store information.",
    },
    {
      icon: ClipboardList,
      title: "Order management",
      description:
        "View incoming orders in your dashboard and keep track of their progress as you prepare and fulfill them.",
    },
    {
      icon: MessageCircle,
      title: "Messenger ordering",
      description:
        "Let customers build their order from your menu and send an organized order summary through Messenger.",
    },
    {
      icon: BarChart3,
      title: "Store analytics",
      description:
        "Review store performance and order activity through your dashboard's analytics tools.",
    },
  ]

  const steps = [
    {
      number: "01",
      title: "Create your store",
      description:
        "Set up your store profile, add your logo and details, and create a public shop link.",
    },
    {
      number: "02",
      title: "Build your menu",
      description:
        "Add products, categories, prices, sizes, photos, payment methods, and available delivery options.",
    },
    {
      number: "03",
      title: "Share and receive orders",
      description:
        "Share your menu link with customers. They can browse, add items to their cart, and submit their order.",
    },
    {
      number: "04",
      title: "Manage your business",
      description:
        "Handle orders, update order status, and review your store activity from your MineYu dashboard.",
    },
  ]

  return (
    <div className="min-h-screen overflow-hidden bg-[#faf9f6] text-stone-900 selection:bg-emerald-200">
      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-stone-200/70 bg-[#faf9f6]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/official-logo.webp"
              alt="MineYu logo"
              className="h-10 w-10 object-contain"
            />
            <span className="text-[23px] font-black tracking-[-0.06em] text-stone-950">
              MineYu
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-[13px] font-semibold text-stone-600 md:flex">
            <a href="#features" className="transition hover:text-emerald-800">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-emerald-800">
              How it works
            </a>
            <a href="#for-businesses" className="transition hover:text-emerald-800">
              Who it's for
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/my-orders"
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-stone-700 transition hover:bg-stone-100"
            >
              <div className="flex justify-center items-center gap-2">
                <ShoppingBasketIcon />
                <p>My Orders</p>
              </div>
            </Link>

            <Link
              to="/login"
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-stone-700 transition hover:bg-stone-100"
            >
              Log in
            </Link>

            <Link
              to="/createStore"
              className="inline-flex items-center gap-2 rounded-xl bg-[#174b38] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/10 transition hover:bg-[#103b2c]"
            >
              Get started <ArrowRight size={16} />
            </Link>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="rounded-xl border border-stone-200 p-2.5 text-stone-700 md:hidden"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-stone-200 bg-[#faf9f6] px-5 py-4 md:hidden">
            <nav className="flex flex-col gap-1 text-sm font-semibold text-stone-700">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-stone-100"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-stone-100"
              >
                How it works
              </a>
              <a
                href="#for-businesses"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-stone-100"
              >
                Who it's for
              </a>

              <Link
                to="/my-orders"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-stone-100"
              >
                My Orders
              </Link>

              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-stone-100"
              >
                Log in
              </Link>

              <Link
                to="/createStore"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 rounded-xl bg-[#174b38] px-4 py-3 text-center text-white"
              >
                Get started
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* HERO */}
        <section className="relative isolate">
          <div
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
            aria-hidden="true"
          >
            <img
              src={herobg}
              alt=""
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#faf9f6]/55 via-[#faf9f6]/75 to-[#faf9f6]" />
          </div>

          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/80 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#174b38] shadow-sm backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Your business, beautifully organized
              </div>

              <h1 className="max-w-2xl text-[clamp(2.8rem,6vw,5.25rem)] font-semibold leading-[1.02] tracking-[-0.065em] text-stone-950">
                Your store.
                <br />
                Your menu.
                <br />
                <span className="font-serif font-medium italic text-[#28634b]">
                  Your way.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-base leading-8 text-stone-600 sm:text-lg">
                Meet MineYu — a simpler way to bring your business online.
                Create your digital store, organize your products, receive
                customer orders, and manage your stores in one place.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/createStore"
                  className="inline-flex items-center justify-center gap-3 rounded-2xl bg-[#174b38] px-7 py-4 text-sm font-bold text-white shadow-xl shadow-emerald-950/15 transition hover:-translate-y-0.5 hover:bg-[#103b2c]"
                >
                  Create your store <ArrowRight size={17} />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white/80 px-7 py-4 text-sm font-bold text-stone-700 backdrop-blur-sm transition hover:border-stone-400 hover:bg-white"
                >
                  Explore features <ChevronRight size={17} />
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-stone-200/80 pt-6 text-xs font-medium text-stone-500">
                <span className="inline-flex items-center gap-2">
                  <Check size={15} className="text-emerald-700" />
                  Multiple stores in one account
                </span>
                <span className="inline-flex items-center gap-2">
                  <Check size={15} className="text-emerald-700" />
                  Shareable digital menu
                </span>
              </div>
            </div>

            {/* PRODUCT PREVIEW */}
            <div className="relative mx-auto w-full max-w-[510px]">
              <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-[#d9c6a7]/40 via-transparent to-emerald-900/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white bg-white p-3 shadow-[0_30px_90px_-35px_rgba(40,50,40,0.35)] sm:p-5">
                <div className="flex items-center justify-between border-b border-stone-100 px-2 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#174b38] text-white">
                      <Store size={19} />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-stone-900">
                        Your Store Dashboard
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-400">
                        Manage your business in one place
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800">
                    Dashboard
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 py-4">
                  <div className="rounded-2xl bg-[#f7f6f2] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-stone-500">
                        My stores
                      </span>
                      <Store size={15} className="text-emerald-800" />
                    </div>
                    <p className="mt-3 text-2xl font-black tracking-tight">01</p>
                    <p className="mt-1 text-[10px] text-stone-400">
                      Store workspace
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#f7f6f2] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-stone-500">
                        Store tools
                      </span>
                      <LayoutDashboard size={15} className="text-emerald-800" />
                    </div>
                    <p className="mt-3 text-2xl font-black tracking-tight">All</p>
                    <p className="mt-1 text-[10px] text-stone-400">
                      In one dashboard
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-stone-100 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-stone-900">
                        Store management
                      </p>
                      <p className="mt-1 text-[10px] text-stone-400">
                        Your everyday business tools
                      </p>
                    </div>
                    <span className="rounded-lg bg-stone-100 p-2 text-stone-500">
                      <Layers3 size={15} />
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { icon: Package, label: "Products" },
                      { icon: Layers3, label: "Categories" },
                      { icon: ClipboardList, label: "Orders" },
                      { icon: BarChart3, label: "Analytics" },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center gap-2.5 rounded-xl bg-[#faf9f6] px-3 py-3"
                      >
                        <item.icon size={15} className="text-[#28634b]" />
                        <span className="text-[11px] font-bold text-stone-700">
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#174b38] p-4 text-white">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                    <Smartphone size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold">Your public menu</p>
                    <p className="mt-1 truncate text-[10px] text-white/65">
                      mineyu.app/t/your-store
                    </p>
                  </div>
                  <ArrowRight size={17} className="shrink-0 text-white/75" />
                </div>
              </div>
              <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-stone-100 bg-white px-4 py-3 shadow-xl sm:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                  <ShoppingBag size={17} />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold text-stone-800">
                    Ready for customer orders
                  </p>
                  <p className="mt-0.5 text-[10px] text-stone-400">
                    From your shareable menu
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="scroll-mt-24 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-14 max-w-2xl text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                Everything in one place
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.045em] text-stone-950 sm:text-4xl">
                The tools to run your online store
              </h2>
              <p className="mt-4 text-sm leading-7 text-stone-500 sm:text-base">
                From setting up your catalog to handling customer orders,
                MineYu brings your day-to-day store operations together.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <article
                  key={feature.title}
                  className="group rounded-[1.6rem] border border-stone-200/80 bg-[#fcfbf8] p-7 transition duration-300 hover:-translate-y-1 hover:border-emerald-900/20 hover:bg-white hover:shadow-xl hover:shadow-stone-900/5"
                >
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf0e9] text-[#20543d] transition group-hover:bg-[#174b38] group-hover:text-white">
                    <feature.icon size={21} strokeWidth={1.8} />
                  </div>
                  <p className="mb-2 text-[10px] font-bold tracking-[0.16em] text-stone-400">
                    0{index + 1}
                  </p>
                  <h3 className="text-lg font-extrabold tracking-tight text-stone-900">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-stone-500">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ORDERING + OPERATIONS */}
        <section className="relative overflow-hidden bg-[#f1f0e9] py-20 sm:py-24">
          <div className="absolute -right-28 top-0 h-80 w-80 rounded-full bg-emerald-900/5 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                A smoother customer experience
              </p>
              <h2 className="mt-4 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.045em] text-stone-950 sm:text-4xl">
                Let customers browse, choose, and send their order.
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-stone-600 sm:text-base">
                Each store gets a public menu customers can open from a shared
                link. They can explore products, select available options, add
                items to their cart, and complete the order details.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  {
                    icon: Search,
                    title: "Easy menu browsing",
                    desc: "Customers can search products and browse by category.",
                  },
                  {
                    icon: ShoppingBag,
                    title: "Cart and checkout",
                    desc: "Customers review their items, quantities, and order details.",
                  },
                  {
                    icon: Truck,
                    title: "Flexible fulfillment",
                    desc: "Show the delivery or pickup methods configured for your store.",
                  },
                  {
                    icon: Wallet,
                    title: "Your payment options",
                    desc: "Display the payment methods your store accepts, such as GCash or cash on delivery when enabled.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#28634b] shadow-sm">
                      <item.icon size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-stone-800">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-6 text-stone-500 sm:text-sm">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mx-auto w-full max-w-md">
              <div className="rounded-[2rem] border border-white bg-white p-4 shadow-[0_25px_70px_-30px_rgba(40,50,40,0.3)] sm:p-5">
                <div className="overflow-hidden rounded-[1.5rem] bg-[#faf9f6]">
                  <div className="bg-[#174b38] px-5 pb-6 pt-5 text-white">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">
                        Digital menu preview
                      </span>
                      <span className="rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold">
                        OPEN
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-3xl italic">
                      Your Store Name
                    </h3>
                    <p className="mt-1 text-xs text-white/65">
                      A little description about your business
                    </p>
                  </div>

                  <div className="p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-stone-900">
                        Our Menu
                      </h4>
                      <span className="text-[10px] text-stone-400">
                        Browse items
                      </span>
                    </div>
                    <div className="mb-4 flex gap-2 overflow-hidden">
                      {["All", "Best Sellers", "Drinks"].map((category, i) => (
                        <span
                          key={category}
                          className={`whitespace-nowrap rounded-full px-3 py-2 text-[9px] font-bold ${
                            i === 0
                              ? "bg-[#174b38] text-white"
                              : "bg-white text-stone-500"
                          }`}
                        >
                          {category}
                        </span>
                      ))}
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          name: "Signature Drink",
                          detail: "Customer favorite",
                          price: "₱89",
                        },
                        {
                          name: "House Special",
                          detail: "Made fresh for you",
                          price: "₱99",
                        },
                      ].map((product, index) => (
                        <div
                          key={product.name}
                          className="flex items-center gap-3 rounded-2xl border border-stone-100 bg-white p-3"
                        >
                          <div
                            className={`flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-xl ${
                              index === 0 ? "bg-[#e9eee5]" : "bg-[#f1e9dc]"
                            }`}
                          >
                            <ShoppingBag
                              size={23}
                              className="text-[#55725d]"
                              strokeWidth={1.5}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-stone-800">
                              {product.name}
                            </p>
                            <p className="mt-1 text-[10px] text-stone-400">
                              {product.detail}
                            </p>
                            <p className="mt-2 text-xs font-black text-[#174b38]">
                              {product.price}
                            </p>
                          </div>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#174b38] text-white">
                            <Plus size={15} />
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl bg-[#174b38] px-4 py-3 text-white">
                      <div className="flex items-center gap-2">
                        <ShoppingBag size={15} />
                        <span className="text-[11px] font-bold">
                          View your cart
                        </span>
                      </div>
                      <ArrowRight size={15} />
                    </div>
                  </div>
                </div>
                <p className="px-2 pb-1 pt-4 text-center text-[10px] text-stone-400">
                  A sample layout to illustrate a MineYu public store menu.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="scroll-mt-24 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-14 max-w-2xl text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                Get started with MineYu
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.045em] text-stone-950 sm:text-4xl">
                From setup to your first order
              </h2>
              <p className="mt-4 text-sm leading-7 text-stone-500 sm:text-base">
                Set up your store, publish your menu, and manage your daily
                operations from one workspace.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <div
                  key={step.number}
                  className="relative rounded-[1.5rem] border border-stone-200 bg-[#fcfbf8] p-6"
                >
                  <div className="mb-7 flex items-center justify-between">
                    <span className="font-serif text-3xl italic text-[#28634b]">
                      {step.number}
                    </span>
                    {index < steps.length - 1 && (
                      <ArrowRight
                        size={17}
                        className="hidden text-stone-300 lg:block"
                      />
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-stone-900">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-stone-500">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FOR BUSINESSES */}
        <section
          id="for-businesses"
          className="scroll-mt-24 border-y border-stone-200/70 bg-[#faf9f6] py-20 sm:py-24"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#28634b]">
                Made for growing businesses
              </p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.045em] text-stone-950 sm:text-4xl">
                Whether you sell a little or a lot, start with your own store.
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-7 text-stone-600 sm:text-base">
                MineYu is designed for sellers who want a more organized way
                to present products and handle orders online — from home-based
                businesses to neighborhood shops.
              </p>
              <Link
                to="/createStore"
                className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#174b38] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#103b2c]"
              >
                Start your store <ArrowRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {[
                {
                  icon: Wallet,
                  title: "Home-based sellers",
                  desc: "Food, drinks, baked goods, and more",
                },
                {
                  icon: Store,
                  title: "Local shops",
                  desc: "A clear online catalog for your customers",
                },
                {
                  icon: ShoppingBag,
                  title: "Online sellers",
                  desc: "Share products through one store link",
                },
                {
                  icon: Users,
                  title: "Growing teams",
                  desc: "Keep store work organized in one place",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-[1.4rem] border border-stone-200/80 bg-white p-5 sm:p-6"
                >
                  <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf0e9] text-[#20543d]">
                    <item.icon size={18} />
                  </div>
                  <h3 className="text-sm font-extrabold text-stone-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-stone-500">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-5 py-20 sm:px-8 sm:py-24">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-[#153f30] px-6 py-14 text-center text-white sm:px-12 sm:py-20">
            <div className="absolute -left-20 -top-28 h-72 w-72 rounded-full bg-white/5 blur-2xl" />
            <div className="absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-[#c4a77d]/15 blur-3xl" />
            <div className="relative">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-emerald-200">
                Your online store starts here
              </p>
              <h2 className="mx-auto mt-5 max-w-2xl font-serif text-4xl italic leading-tight tracking-[-0.035em] sm:text-5xl">
                Make room for your business to grow.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/70 sm:text-base">
                Bring your products, customers, and store operations together
                with MineYu.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/createStore"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e3c99f] px-7 py-4 text-sm font-extrabold text-[#183d2f] transition hover:bg-[#f0dcb9]"
                >
                  Create your store <ArrowRight size={16} />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-white/20 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  I already have an account
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-xs text-stone-500 sm:px-8 md:flex-row md:items-center md:justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/icon.png"
              alt="MineYu logo"
              className="h-8 w-8 object-contain"
            />
            <span className="text-base font-black tracking-[-0.05em] text-stone-900">
              MineYu
            </span>
            <span className="text-stone-400">• Your business, organized.</span>
          </Link>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="#features" className="transition hover:text-stone-900">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-stone-900">
              How it works
            </a>
            <Link
              to="/my-orders"
              className="font-semibold text-[#28634b] transition hover:text-stone-900"
            >
              My Orders
            </Link>
            <Link to="/login" className="transition hover:text-stone-900">
              Log in
            </Link>
            <Link to="/createStore" className="transition hover:text-stone-900">
              Create store
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default HomePage

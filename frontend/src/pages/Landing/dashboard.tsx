import { useEffect, useMemo, useState } from "react";
import Autoplay from "embla-carousel-autoplay";
import {
  ArrowRight,
  Boxes,
  ChartNoAxesColumn,
  LogIn,
  Menu,
  Moon,
  Package,
  ReceiptIndianRupee,
  ShoppingCart,
  Store,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import AuthModel from "./authModel";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "../../components/ui/carousel";
import {useNavigate} from "react-router-dom";

type Theme = "light" | "dark";

const navigationItems = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Gallery", href: "#gallery" },
];

const heroSlides = [
  {
    src: "https://images.unsplash.com/photo-1660583494731-57fa5d954377?w=900&auto=format&fit=crop&q=80",
    alt: "Retail shelves with organized packaged goods",
    label: "Stock visibility",
  },
  {
    src: "https://images.unsplash.com/photo-1601599561213-832382fd07ba?w=900&auto=format&fit=crop&q=80",
    alt: "Small retail store counter with inventory",
    label: "Store ordering",
  },
  {
    src: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=900&auto=format&fit=crop&q=80",
    alt: "Business owner reviewing sales on a laptop",
    label: "Sales insights",
  },
];

const platformStats = [
  { value: "24/7", label: "stock clarity" },
  { value: "1-click", label: "billing flow" },
  { value: "Multi-store", label: "network view" },
];

const features = [
  {
    icon: Boxes,
    title: "Inventory Control",
    description:
      "Admin manages central stock, product prices, and SKU quantities in real time.",
  },
  {
    icon: ShoppingCart,
    title: "Smart Order Requests",
    description:
      "Retailers request stock directly while approvals and denials keep inventory accurate.",
  },
  {
    icon: ReceiptIndianRupee,
    title: "Automated Billing",
    description:
      "Accepted orders convert into itemised bills per store without manual grouping.",
  },
  {
    icon: TrendingUp,
    title: "Sales Recording",
    description:
      "Store owners log daily retail sales with pricing pulled from central stock.",
  },
  {
    icon: ChartNoAxesColumn,
    title: "BI Analytics",
    description:
      "Track daily, monthly, per-store, and product-wise performance from one view.",
  },
  {
    icon: Store,
    title: "Multi-Store Network",
    description:
      "Manage unlimited kirana stores with full records, billing history, and activity.",
  },
];

const Dashboard = () => {
  const [openAuthModel, setOpenAuthModel] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });

  const navigate = useNavigate();

  const autoplay = useMemo(
    () =>
      Autoplay({
        delay: 5000,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
      }),
    [],
  );

  const isDark = theme === "dark";

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark, theme]);

  const closeSignUp = () => {
    setOpenAuthModel(false);
  };

  const openAuth = () => {
    setMobileMenuOpen(false);
    setOpenAuthModel(true);
  };

  const pageBackground = isDark
    ? "bg-[#08111f] text-slate-50"
    : "bg-[#f7f9fc] text-slate-950";
  const mutedText = isDark ? "text-slate-300" : "text-slate-600";
  const subtleBorder = isDark ? "border-white/10" : "border-slate-200";
  const panel = isDark
    ? "border-white/10 bg-white/[0.04] shadow-black/20"
    : "border-slate-200 bg-white shadow-slate-200/70";

  return (
    <div className={`min-h-screen ${pageBackground}`}>
      <header
        className={`sticky top-0 z-40 border-b ${subtleBorder} ${
          isDark ? "bg-[#08111f]/90" : "bg-white/90"
        } backdrop-blur-xl`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#home"
            className="flex items-center gap-2 text-base font-bold tracking-wide sm:text-lg"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span
              className={`grid size-10 place-items-center rounded-lg ${
                isDark ? "bg-amber-300 text-slate-950" : "bg-slate-950 text-white"
              }`}
            >
              <Package className="size-5" />
            </span>
            BISUPPLY
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            {navigationItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`${mutedText} transition hover:text-amber-500`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              aria-label="Toggle theme"
              aria-pressed={isDark}
              className={`grid size-10 place-items-center rounded-lg border ${subtleBorder} transition ${
                isDark
                  ? "bg-white/5 text-amber-300 hover:bg-white/10"
                  : "bg-white text-slate-800 hover:bg-slate-100"
              }`}
              onClick={toggleTheme}
            >
              {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </button>
            <button
              type="button"
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${
                isDark
                  ? "bg-amber-300 text-slate-950 hover:bg-amber-200"
                  : "bg-slate-950 text-white hover:bg-slate-800"
              }`}
              onClick={openAuth}
            >
              Login
              <LogIn className="size-4" />
            </button>
            {/* <button onClick={()=> navigate("/user-dashboard")}>user side</button>
            <button onClick={()=> navigate("//admin-dashboard")}>admin side</button> */}
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className={`grid size-10 place-items-center rounded-lg border md:hidden ${subtleBorder}`}
            onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
          >
            {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {mobileMenuOpen ? (
          <div className={`border-t px-4 pb-4 md:hidden ${subtleBorder}`}>
            <nav className="mx-auto flex max-w-7xl flex-col gap-2 py-3 text-sm font-medium">
              {navigationItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-2 ${mutedText} ${
                    isDark ? "hover:bg-white/10" : "hover:bg-slate-100"
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="mx-auto flex max-w-7xl items-center gap-3">
              <button
                type="button"
                aria-label="Toggle theme"
                aria-pressed={isDark}
                className={`grid size-10 place-items-center rounded-lg border ${subtleBorder}`}
                onClick={toggleTheme}
              >
                {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
              </button>
              <button
                type="button"
                className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold ${
                  isDark
                    ? "bg-amber-300 text-slate-950"
                    : "bg-slate-950 text-white"
                }`}
                onClick={openAuth}
              >
                Login
                <LogIn className="size-4" />
              </button>
            </div>
          </div>
        ) : null}
      </header>

      {openAuthModel ? <AuthModel closeSignUp={closeSignUp} /> : null}

      <main>
        <section id="home" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-14">
            <div>
              <p
                className={`mb-4 inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${subtleBorder} ${
                  isDark ? "text-amber-200" : "text-amber-700"
                }`}
              >
                Kirana supply intelligence
              </p>
              <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-normal sm:text-5xl lg:text-6xl">
                Wholesale and retail supply, managed from one dashboard.
              </h1>
              <p className={`mt-5 max-w-2xl text-base leading-7 sm:text-lg ${mutedText}`}>
                Connect wholesalers and kirana retailers with cleaner inventory,
                faster approvals, automated bills, and sales insights that are
                easy to act on.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  className={`inline-flex h-12 items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold transition ${
                    isDark
                      ? "bg-amber-300 text-slate-950 hover:bg-amber-200"
                      : "bg-slate-950 text-white hover:bg-slate-800"
                  }`}
                  onClick={openAuth}
                >
                  Get started
                  <ArrowRight className="size-4" />
                </button>
                <a
                  href="#features"
                  className={`inline-flex h-12 items-center justify-center rounded-lg border px-5 text-sm font-bold transition ${subtleBorder} ${
                    isDark ? "hover:bg-white/10" : "hover:bg-white"
                  }`}
                >
                  View features
                </a>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {platformStats.map((stat) => (
                  <div
                    key={stat.label}
                    className={`rounded-lg border p-4 shadow-sm ${panel}`}
                  >
                    <p className="text-xl font-black">{stat.value}</p>
                    <p className={`mt-1 text-sm ${mutedText}`}>{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div id="gallery" className={`rounded-lg border p-2 shadow-2xl ${panel}`}>
              <Carousel
                opts={{ loop: true }}
                plugins={[autoplay]}
                className="w-full"
              >
                <CarouselContent className="-ml-2">
                  {heroSlides.map((slide) => (
                    <CarouselItem key={slide.src} className="pl-2">
                      <div className="relative overflow-hidden rounded-md">
                        <img
                          className="aspect-[4/3] w-full object-cover sm:aspect-[16/11] lg:aspect-[5/4]"
                          src={slide.src}
                          alt={slide.alt}
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4">
                          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-950">
                            {slide.label}
                          </span>
                        </div>
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="left-3 border-white/40 bg-white/90 text-slate-950 hover:bg-white disabled:opacity-40" />
                <CarouselNext className="right-3 border-white/40 bg-white/90 text-slate-950 hover:bg-white disabled:opacity-40" />
              </Carousel>
            </div>
          </div>
        </section>

        <section
          id="features"
          className={`border-y ${subtleBorder} ${
            isDark ? "bg-white/[0.03]" : "bg-white"
          }`}
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="max-w-2xl">
              <p
                className={`text-sm font-bold uppercase tracking-[0.18em] ${
                  isDark ? "text-amber-200" : "text-amber-700"
                }`}
              >
                Platform features
              </p>
              <h2 className="mt-3 text-3xl font-black tracking-normal sm:text-4xl">
                Everything your supply chain needs
              </h2>
              <p className={`mt-3 text-base leading-7 ${mutedText}`}>
                Built for repeated daily work across stock, ordering, billing,
                sales capture, and management reporting.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className={`rounded-lg border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl ${panel}`}
                  >
                    <div
                      className={`grid size-11 place-items-center rounded-lg ${
                        isDark
                          ? "bg-amber-300/15 text-amber-200"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      <Icon className="size-5" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
                    <p className={`mt-2 text-sm leading-6 ${mutedText}`}>
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer
        className={`border-t ${subtleBorder} ${
          isDark ? "bg-[#08111f]" : "bg-[#f7f9fc]"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className={mutedText}>
            Business intelligence and supply chain management for Indian retail
            networks.
          </p>
          <p className="font-bold">BISUPPLY</p>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;

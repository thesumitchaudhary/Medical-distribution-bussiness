import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AdminAppSidebar } from "../../components/admin-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  BarChart3,
  CalendarDays,
  Download,
  IndianRupee,
  Moon,
  PackageCheck,
  ReceiptText,
  Search,
  ShoppingCart,
  Sun,
} from "lucide-react";

type Theme = "dark" | "light";
type ReportView = "All Sales" | "Today" | "Monthly" | "Store Graph";

type SaleRecord = {
  id: number;
  store: string;
  product: string;
  quantity: number;
  unitPrice: number;
  date: string;
};

type MetricCard = {
  title: string;
  value: string;
  detail: string;
  icon: ReactNode;
};

const todayDate = "2026-07-14";
const currentMonth = "2026-07";

const reportViews: ReportView[] = [
  "All Sales",
  "Today",
  "Monthly",
  "Store Graph",
];

const salesRecords: SaleRecord[] = [
  {
    id: 1,
    store: "Patel Pharma",
    product: "Paracetamol 500mg",
    quantity: 40,
    unitPrice: 12,
    date: "2026-06-25",
  },
  {
    id: 2,
    store: "Sharma Medical Store",
    product: "Vitamin D3 60K",
    quantity: 6,
    unitPrice: 120,
    date: "2026-06-26",
  },
  {
    id: 3,
    store: "MedPlus Central",
    product: "Cough Syrup 100ml",
    quantity: 18,
    unitPrice: 84,
    date: "2026-07-01",
  },
  {
    id: 4,
    store: "City Care Pharmacy",
    product: "Amoxicillin 250mg",
    quantity: 30,
    unitPrice: 46,
    date: "2026-07-10",
  },
  {
    id: 5,
    store: "Sharma Medical Store",
    product: "Paracetamol 500mg",
    quantity: 80,
    unitPrice: 12,
    date: "2026-07-14",
  },
  {
    id: 6,
    store: "Patel Pharma",
    product: "ORS Sachet",
    quantity: 50,
    unitPrice: 18,
    date: "2026-07-14",
  },
  {
    id: 7,
    store: "MedPlus Central",
    product: "Vitamin D3 60K",
    quantity: 10,
    unitPrice: 120,
    date: "2026-07-14",
  },
  {
    id: 8,
    store: "City Care Pharmacy",
    product: "Paracetamol 500mg",
    quantity: 25,
    unitPrice: 12,
    date: "2026-07-13",
  },
  {
    id: 9,
    store: "Sharma Medical Store",
    product: "Cough Syrup 100ml",
    quantity: 15,
    unitPrice: 84,
    date: "2026-07-12",
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN");
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  style: "currency",
  currency: "INR",
});

const getSaleTotal = (sale: SaleRecord) => sale.quantity * sale.unitPrice;

const buildGraphRows = (
  sales: SaleRecord[],
  keySelector: (sale: SaleRecord) => string,
  valueSelector: (sale: SaleRecord) => number,
) => {
  const totals = sales.reduce<Record<string, number>>((result, sale) => {
    const key = keySelector(sale);
    result[key] = (result[key] ?? 0) + valueSelector(sale);
    return result;
  }, {});

  const highestValue = Math.max(...Object.values(totals), 1);

  return Object.entries(totals)
    .map(([label, value]) => ({
      label,
      value,
      level: Math.max(8, Math.round((value / highestValue) * 100)),
    }))
    .sort((firstRow, secondRow) => secondRow.value - firstRow.value);
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });
  const [activeView, setActiveView] = useState<ReportView>("All Sales");
  const [query, setQuery] = useState("");

  const isDark = theme === "dark";

  const activeSales = useMemo(() => {
    if (activeView === "Today") {
      return salesRecords.filter((sale) => sale.date === todayDate);
    }

    if (activeView === "Monthly") {
      return salesRecords.filter((sale) => sale.date.startsWith(currentMonth));
    }

    return salesRecords;
  }, [activeView]);

  const tableSales = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();

    if (!searchTerm) return activeSales;

    return activeSales.filter(
      (sale) =>
        sale.store.toLowerCase().includes(searchTerm) ||
        sale.product.toLowerCase().includes(searchTerm) ||
        sale.date.includes(searchTerm),
    );
  }, [activeSales, query]);

  const summary = useMemo(() => {
    const totalRevenue = activeSales.reduce(
      (sum, sale) => sum + getSaleTotal(sale),
      0,
    );
    const totalUnits = activeSales.reduce((sum, sale) => sum + sale.quantity, 0);
    const averageTransaction =
      activeSales.length > 0 ? totalRevenue / activeSales.length : 0;

    return {
      averageTransaction,
      totalRevenue,
      totalTransactions: activeSales.length,
      totalUnits,
    };
  }, [activeSales]);

  const storeGraphRows = useMemo(
    () =>
      buildGraphRows(
        activeSales,
        (sale) => sale.store,
        (sale) => getSaleTotal(sale),
      ),
    [activeSales],
  );

  const productGraphRows = useMemo(
    () =>
      buildGraphRows(
        activeSales,
        (sale) => sale.product,
        (sale) => sale.quantity,
      ).slice(0, 4),
    [activeSales],
  );

  const metrics: MetricCard[] = [
    {
      title: "Total Transactions",
      value: numberFormatter.format(summary.totalTransactions),
      detail: `${numberFormatter.format(summary.totalUnits)} units sold`,
      icon: <ReceiptText className="size-5 text-primary" />,
    },
    {
      title: "Total Revenue",
      value: currencyFormatter.format(summary.totalRevenue),
      detail: "Net sales value",
      icon: <IndianRupee className="size-5 text-primary" />,
    },
    {
      title: "Avg. Transaction",
      value: currencyFormatter.format(summary.averageTransaction),
      detail: "Per sale record",
      icon: <ShoppingCart className="size-5 text-primary" />,
    },
    {
      title: "Report Range",
      value: activeView === "Today" ? "Today" : activeView,
      detail: activeView === "Monthly" ? "July 2026" : "Filtered view",
      icon: <CalendarDays className="size-5 text-primary" />,
    },
  ];

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark, theme]);

  const subtleBorder = isDark ? "border-white/10" : "border-slate-200";

  return (
    <SidebarProvider>
      <AdminAppSidebar />
      <SidebarInset className="h-screen flex flex-col">
        <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/admin-dashboard">
                    BISUPPLY
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Reports</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <button
            type="button"
            aria-label="Toggle theme"
            aria-pressed={isDark}
            className={`mr-4 grid size-10 place-items-center rounded-lg border ${subtleBorder} transition ${
              isDark
                ? "bg-white/5 text-[#72e3ad] hover:bg-white/10"
                : "bg-white text-slate-800 hover:bg-slate-100"
            }`}
            onClick={toggleTheme}
          >
            {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-4 rounded-xl bg-muted/50 p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Sales intelligence
                  </p>
                  <h1 className="text-2xl font-semibold text-foreground">
                    Reports
                  </h1>
                </div>

                <Button type="button" variant="outline" className="w-full sm:w-fit">
                  <Download className="size-4" />
                  Export Report
                </Button>
              </div>

              <nav aria-label="Report views">
                <div className="grid gap-2 rounded-xl bg-background/60 p-1 sm:inline-grid sm:grid-cols-4">
                  {reportViews.map((view) => (
                    <button
                      key={view}
                      type="button"
                      onClick={() => setActiveView(view)}
                      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                        activeView === view
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {view}
                    </button>
                  ))}
                </div>
              </nav>
            </section>

            <section className="grid auto-rows-min gap-4 md:grid-cols-2 xl:grid-cols-4">
              {metrics.map((metric) => (
                <article
                  className="aspect-video rounded-xl bg-muted/50 p-5"
                  key={metric.title}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-sm font-medium text-muted-foreground">
                        {metric.title}
                      </h4>
                      {metric.icon}
                    </div>
                    <div>
                      <p className="text-2xl font-semibold leading-none xl:text-3xl">
                        {metric.value}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {metric.detail}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-h-[560px] rounded-xl bg-muted/50">
                <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h4 className="text-lg font-semibold">Sales Records</h4>
                    <p className="text-sm text-muted-foreground">
                      {tableSales.length} of {activeSales.length} transactions
                    </p>
                  </div>

                  <div className="relative w-full lg:max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      placeholder="Search store, product, date"
                      className="pl-9"
                      aria-label="Search report records"
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </div>
                </div>

                <div className="overflow-x-auto px-5 pb-5">
                  <table className="w-full min-w-[820px] overflow-hidden rounded-xl text-left text-sm">
                    <thead className="border-y bg-background/70 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Store</th>
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">Quantity</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 text-right font-medium">
                          Unit Price
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y bg-background/40">
                      {tableSales.map((sale) => (
                        <tr
                          className="transition-colors hover:bg-background/70"
                          key={sale.id}
                        >
                          <td className="px-4 py-4 font-medium">
                            {sale.store}
                          </td>
                          <td className="px-4 py-4 text-muted-foreground">
                            {sale.product}
                          </td>
                          <td className="px-4 py-4">
                            {numberFormatter.format(sale.quantity)} units
                          </td>
                          <td className="px-4 py-4 text-muted-foreground">
                            {sale.date}
                          </td>
                          <td className="px-4 py-4 text-right">
                            {currencyFormatter.format(sale.unitPrice)}
                          </td>
                          <td className="px-4 py-4 text-right font-medium">
                            {currencyFormatter.format(getSaleTotal(sale))}
                          </td>
                        </tr>
                      ))}

                      {tableSales.length === 0 ? (
                        <tr>
                          <td
                            className="px-4 py-10 text-center text-muted-foreground"
                            colSpan={6}
                          >
                            No sales records found.
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </div>

              <aside className="grid gap-4">
                <div className="rounded-xl bg-muted/50 p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-semibold">Store Graph</h4>
                      <p className="text-sm text-muted-foreground">
                        Revenue by store
                      </p>
                    </div>
                    <BarChart3 className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-4">
                    {storeGraphRows.map((row) => (
                      <div className="grid gap-2" key={row.label}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate font-medium">
                            {row.label}
                          </span>
                          <span className="shrink-0 text-muted-foreground">
                            {currencyFormatter.format(row.value)}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-background">
                          <span
                            className="block h-full rounded-full bg-primary"
                            style={{ width: `${row.level}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-semibold">Product Mix</h4>
                      <p className="text-sm text-muted-foreground">
                        Units sold by product
                      </p>
                    </div>
                    <PackageCheck className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-4">
                    {productGraphRows.map((row) => (
                      <div className="grid gap-2" key={row.label}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate font-medium">
                            {row.label}
                          </span>
                          <span className="shrink-0 text-muted-foreground">
                            {numberFormatter.format(row.value)} units
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-background">
                          <span
                            className="block h-full rounded-full bg-amber-500"
                            style={{ width: `${row.level}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            </section>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

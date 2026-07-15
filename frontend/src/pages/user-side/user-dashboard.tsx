import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  CalendarDays,
  Clock3,
  IndianRupee,
  Moon,
  PackageCheck,
  PackagePlus,
  ReceiptText,
  ShoppingCart,
  Sun,
} from "lucide-react";

type Theme = "dark" | "light";
type RequestStatus = "Pending" | "Approved" | "Rejected";
type BillStatus = "Generated" | "Paid" | "Due";

type StockRequest = {
  id: number;
  product: string;
  quantity: number;
  date: string;
  status: RequestStatus;
};

type BillRecord = {
  id: string;
  items: number;
  total: number;
  date: string;
  status: BillStatus;
};

type SaleRecord = {
  id: number;
  product: string;
  quantity: number;
  total: number;
  date: string;
};

type MetricCard = {
  title: string;
  value: string;
  detail: string;
  icon: ReactNode;
};

const todayDate = "2026-07-14";

const stockRequests: StockRequest[] = [
  {
    id: 1,
    product: "Dolo 650",
    quantity: 100,
    date: "2026-06-29",
    status: "Pending",
  },
  {
    id: 2,
    product: "Paracetamol 500mg",
    quantity: 200,
    date: "2026-06-29",
    status: "Pending",
  },
  {
    id: 3,
    product: "Vitamin D3 60K",
    quantity: 24,
    date: "2026-07-11",
    status: "Approved",
  },
];

const bills: BillRecord[] = [
  {
    id: "BIS-2026-0007",
    items: 2,
    total: 10500,
    date: "2026-06-25",
    status: "Generated",
  },
  {
    id: "BIS-2026-0008",
    items: 4,
    total: 4240,
    date: "2026-07-12",
    status: "Due",
  },
];

const sales: SaleRecord[] = [
  {
    id: 1,
    product: "Paracetamol 500mg",
    quantity: 40,
    total: 480,
    date: "2026-07-14",
  },
  {
    id: 2,
    product: "ORS Sachet",
    quantity: 10,
    total: 180,
    date: "2026-07-14",
  },
  {
    id: 3,
    product: "Vitamin D3 60K",
    quantity: 6,
    total: 720,
    date: "2026-07-12",
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN");
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  style: "currency",
  currency: "INR",
});

const getRequestStatusClassName = (status: RequestStatus) => {
  if (status === "Approved") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
  }

  if (status === "Rejected") {
    return "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300";
  }

  return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
};

const getBillStatusClassName = (status: BillStatus) => {
  if (status === "Paid") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
  }

  if (status === "Due") {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
  }

  return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300";
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });

  const isDark = theme === "dark";

  const summary = useMemo(() => {
    const pendingRequests = stockRequests.filter(
      (request) => request.status === "Pending",
    ).length;
    const todaySales = sales.filter((sale) => sale.date === todayDate);
    const todayRevenue = todaySales.reduce((sum, sale) => sum + sale.total, 0);
    const totalBilled = bills.reduce((sum, bill) => sum + bill.total, 0);

    return {
      billCount: bills.length,
      pendingRequests,
      todayRevenue,
      todayTransactions: todaySales.length,
      totalBilled,
    };
  }, []);

  const metrics: MetricCard[] = [
    {
      title: "Pending Requests",
      value: numberFormatter.format(summary.pendingRequests),
      detail: "Awaiting admin response",
      icon: <Clock3 className="size-5 text-amber-500" />,
    },
    {
      title: "My Bills",
      value: numberFormatter.format(summary.billCount),
      detail: "Generated invoices",
      icon: <ReceiptText className="size-5 text-primary" />,
    },
    {
      title: "Today's Sales",
      value: currencyFormatter.format(summary.todayRevenue),
      detail: `${summary.todayTransactions} transactions`,
      icon: <IndianRupee className="size-5 text-primary" />,
    },
    {
      title: "Total Billed",
      value: currencyFormatter.format(summary.totalBilled),
      detail: "Current billing value",
      icon: <ShoppingCart className="size-5 text-primary" />,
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
      <AppSidebar />
      <SidebarInset className="h-screen flex flex-col">
        <header className="sticky top-0 z-50 flex justify-between mx-5 h-16 shrink-0 items-center gap-2 border-b bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/user-dashboard">
                    BISUPPLY
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Dashboard</BreadcrumbPage>
                </BreadcrumbItem>અ
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <button
            type="button"
            aria-label="Toggle theme"
            aria-pressed={isDark}
            className={`grid size-10 place-items-center rounded-lg border ${subtleBorder} transition ${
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
            <section className="flex flex-col gap-3 rounded-xl bg-muted/50 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Store workspace
                </p>
                <h1 className="text-2xl font-semibold text-foreground">
                  Dashboard
                </h1>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild variant="outline">
                  <a href="/user-requeststock">
                    <PackagePlus className="size-4" />
                    Request Stock
                  </a>
                </Button>
                <Button asChild>
                  <a href="/user-recordsale">
                    <ShoppingCart className="size-4" />
                    Record Sale
                  </a>
                </Button>
              </div>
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

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
              <div className="min-h-[520px] rounded-xl bg-muted/50">
                <div className="flex items-center justify-between gap-3 p-5">
                  <div>
                    <h4 className="text-lg font-semibold">Stock Requests</h4>
                    <p className="text-sm text-muted-foreground">
                      {stockRequests.length} recent requests
                    </p>
                  </div>
                  <PackageCheck className="size-5 text-primary" />
                </div>

                <div className="overflow-x-auto px-5 pb-5">
                  <table className="w-full min-w-[640px] overflow-hidden rounded-xl text-left text-sm">
                    <thead className="border-y bg-background/70 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">Quantity</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 text-center font-medium">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y bg-background/40">
                      {stockRequests.map((request) => (
                        <tr
                          className="transition-colors hover:bg-background/70"
                          key={request.id}
                        >
                          <td className="px-4 py-4 font-medium">
                            {request.product}
                          </td>
                          <td className="px-4 py-4">
                            {numberFormatter.format(request.quantity)} units
                          </td>
                          <td className="px-4 py-4 text-muted-foreground">
                            {request.date}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${getRequestStatusClassName(
                                request.status,
                              )}`}
                            >
                              {request.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <aside className="grid gap-4">
                <div className="rounded-xl bg-muted/50 p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-semibold">Latest Bills</h4>
                      <p className="text-sm text-muted-foreground">
                        Generated billing records
                      </p>
                    </div>
                    <ReceiptText className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-3">
                    {bills.map((bill) => (
                      <div
                        className="rounded-xl border border-border/60 bg-background/60 p-4"
                        key={bill.id}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium">{bill.id}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {bill.items} items / {bill.date}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-1 text-xs font-medium ${getBillStatusClassName(
                              bill.status,
                            )}`}
                          >
                            {bill.status}
                          </span>
                        </div>
                        <p className="mt-4 text-xl font-semibold">
                          {currencyFormatter.format(bill.total)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-semibold">Recent Sales</h4>
                      <p className="text-sm text-muted-foreground">
                        Latest recorded sales
                      </p>
                    </div>
                    <CalendarDays className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-3">
                    {sales.slice(0, 3).map((sale) => (
                      <div
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/60 p-4"
                        key={sale.id}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{sale.product}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {numberFormatter.format(sale.quantity)} units
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">
                            {currencyFormatter.format(sale.total)}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {sale.date}
                          </p>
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

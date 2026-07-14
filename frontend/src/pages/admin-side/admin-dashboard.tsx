import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AdminAppSidebar } from "@/components/admin-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import Chart from "../../components/chart";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock3,
  IndianRupee,
  Moon,
  PackageCheck,
  ReceiptText,
  ShoppingCart,
  Store,
  Sun,
} from "lucide-react";

type Theme = "dark" | "light";
type RequestStatus = "Pending" | "Review" | "Approved";

type StockItem = {
  product: string;
  quantity: number;
  price: number;
  reorderPoint: number;
};

type PendingRequest = {
  id: number;
  store: string;
  product: string;
  quantity: string;
  date: string;
  status: RequestStatus;
};

type StorePerformance = {
  store: string;
  orders: number;
  revenue: number;
};

type MetricCard = {
  title: string;
  value: string;
  detail: string;
  icon: ReactNode;
  trend?: string;
};

const stockItems: StockItem[] = [
  {
    product: "Paracetamol 500mg",
    quantity: 2000,
    price: 12,
    reorderPoint: 400,
  },
  {
    product: "Amoxicillin 250mg",
    quantity: 640,
    price: 46,
    reorderPoint: 500,
  },
  {
    product: "Vitamin D3 Softgel",
    quantity: 320,
    price: 18,
    reorderPoint: 350,
  },
  {
    product: "Cough Syrup 100ml",
    quantity: 155,
    price: 84,
    reorderPoint: 180,
  },
];

const pendingRequests: PendingRequest[] = [
  {
    id: 1,
    store: "Sharma Medical Store",
    product: "Paracetamol 500mg",
    quantity: "200 units",
    date: "2026-06-29",
    status: "Pending",
  },
  {
    id: 2,
    store: "MedPlus Central",
    product: "Vitamin D3 Softgel",
    quantity: "120 units",
    date: "2026-07-02",
    status: "Review",
  },
  {
    id: 3,
    store: "City Care Pharmacy",
    product: "Cough Syrup 100ml",
    quantity: "80 units",
    date: "2026-07-06",
    status: "Approved",
  },
];

const storePerformance: StorePerformance[] = [
  {
    store: "Sharma Medical Store",
    orders: 18,
    revenue: 108400,
  },
  {
    store: "MedPlus Central",
    orders: 13,
    revenue: 86750,
  },
  {
    store: "City Care Pharmacy",
    orders: 9,
    revenue: 52100,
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

  if (status === "Review") {
    return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300";
  }

  return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });

  const isDark = theme === "dark";

  const dashboardStats = useMemo(() => {
    const stockValue = stockItems.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0,
    );
    const totalOrders = storePerformance.reduce(
      (sum, storeItem) => sum + storeItem.orders,
      0,
    );
    const totalBilled = storePerformance.reduce(
      (sum, storeItem) => sum + storeItem.revenue,
      0,
    );
    const lowStockCount = stockItems.filter(
      (item) => item.quantity <= item.reorderPoint,
    ).length;

    return {
      lowStockCount,
      pendingCount: pendingRequests.filter(
        (request) => request.status !== "Approved",
      ).length,
      stockValue,
      totalBilled,
      totalOrders,
    };
  }, []);

  const metrics: MetricCard[] = [
    {
      title: "Total Stock Value",
      value: currencyFormatter.format(dashboardStats.stockValue),
      detail: `${stockItems.length} SKUs in warehouse`,
      icon: <PackageCheck className="size-5 text-primary" />,
      trend: "+8.2%",
    },
    {
      title: "Pending Requests",
      value: numberFormatter.format(dashboardStats.pendingCount),
      detail: "Awaiting admin decision",
      icon: <Clock3 className="size-5 text-amber-500" />,
    },
    {
      title: "Today's Revenue",
      value: currencyFormatter.format(18750),
      detail: `${dashboardStats.totalOrders} transactions this cycle`,
      icon: <IndianRupee className="size-5 text-primary" />,
      trend: "+12.4%",
    },
    {
      title: "Total Billed",
      value: currencyFormatter.format(dashboardStats.totalBilled),
      detail: "Across active stores",
      icon: <ReceiptText className="size-5 text-primary" />,
    },
  ];

  const stockLevels = useMemo(() => {
    const highestQuantity = Math.max(
      ...stockItems.map((item) => item.quantity),
      1,
    );

    return stockItems.map((item) => ({
      ...item,
      level: Math.max(8, Math.round((item.quantity / highestQuantity) * 100)),
      needsAttention: item.quantity <= item.reorderPoint,
    }));
  }, []);

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", isDark);
  }, [theme, isDark]);

  const subtleBorder = isDark ? "border-white/10" : "border-slate-200";

  return (
    <SidebarProvider>
      <AdminAppSidebar />

      <SidebarInset className="h-screen flex flex-col">
        <header className="sticky top-0 z-50 mx-5 flex justify-between h-16 shrink-0 items-center gap-2 border-b bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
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
                  <BreadcrumbPage>Dashboard</BreadcrumbPage>
                </BreadcrumbItem>

          
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <button
            type="button"
            aria-label="Toggle theme"
            aria-pressed={isDark}
            onClick={toggleTheme}
            className={`grid size-10 place-items-center rounded-lg  transition ${
              isDark
                ? `bg-white/5 text-[#72e3ad] hover:bg-white/10 ${subtleBorder}`
                : `bg-white text-slate-800 hover:bg-slate-100 ${subtleBorder}`
            }`}
          >
            {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-4">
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
                      <div className="flex items-end justify-between gap-3">
                        <p className="text-2xl font-semibold leading-none xl:text-3xl">
                          {metric.value}
                        </p>
                        {metric.trend ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                            <ArrowUpRight className="size-3" />
                            {metric.trend}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {metric.detail}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
              <div className="min-h-[430px] rounded-xl bg-muted/50 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-lg font-semibold">Revenue Overview</h4>
                    <p className="text-sm text-muted-foreground">
                      Monthly billing trend
                    </p>
                  </div>

                  <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-sm text-muted-foreground">
                    <ShoppingCart className="size-4 text-primary" />
                    {numberFormatter.format(dashboardStats.totalOrders)} orders
                  </div>
                </div>

                <div className="mt-6 h-[320px]">
                  <Chart />
                </div>
              </div>

              <div className="min-h-[430px] rounded-xl bg-muted/50 p-5">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-semibold">Stock Levels</h4>
                    <p className="text-sm text-muted-foreground">
                      Live warehouse balance
                    </p>
                  </div>
                  <AlertTriangle className="size-5 text-amber-500" />
                </div>

                <div className="grid gap-5">
                  {stockLevels.map((item) => (
                    <div className="grid gap-2" key={item.product}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate font-medium">
                          {item.product}
                        </span>
                        <span className="shrink-0 text-muted-foreground">
                          {numberFormatter.format(item.quantity)} units
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-background">
                        <span
                          className={`block h-full rounded-full ${
                            item.needsAttention ? "bg-amber-500" : "bg-primary"
                          }`}
                          style={{ width: `${item.level}%` }}
                        />
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Reorder at {numberFormatter.format(item.reorderPoint)}{" "}
                        units
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-h-[420px] rounded-xl bg-muted/50">
                <div className="flex items-center justify-between gap-3 p-5">
                  <div>
                    <h4 className="text-lg font-semibold">Pending Requests</h4>
                    <p className="text-sm text-muted-foreground">
                      Store stock requests needing follow-up
                    </p>
                  </div>
                  <Clock3 className="size-5 text-primary" />
                </div>

                <div className="overflow-x-auto px-5 pb-5">
                  <table className="w-full min-w-[720px] overflow-hidden rounded-xl text-left text-sm">
                    <thead className="border-y bg-background/70 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Store</th>
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">Quantity</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 text-center font-medium">
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y bg-background/40">
                      {pendingRequests.map((request) => (
                        <tr
                          className="transition-colors hover:bg-background/70"
                          key={request.id}
                        >
                          <td className="px-4 py-4 font-medium">
                            {request.store}
                          </td>
                          <td className="px-4 py-4 text-muted-foreground">
                            {request.product}
                          </td>
                          <td className="px-4 py-4">{request.quantity}</td>
                          <td className="px-4 py-4 text-muted-foreground">
                            {request.date}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${getRequestStatusClassName(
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

              <div className="min-h-[420px] rounded-xl bg-muted/50 p-5">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-semibold">Store Performance</h4>
                    <p className="text-sm text-muted-foreground">
                      Top billing stores
                    </p>
                  </div>
                  <Store className="size-5 text-primary" />
                </div>

                <div className="grid gap-3">
                  {storePerformance.map((storeItem, index) => (
                    <div
                      className="rounded-xl border border-border/60 bg-background/60 p-4"
                      key={storeItem.store}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {storeItem.store}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {numberFormatter.format(storeItem.orders)} orders
                          </p>
                        </div>
                        <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
                          #{index + 1}
                        </span>
                      </div>

                      <p className="mt-4 text-xl font-semibold">
                        {currencyFormatter.format(storeItem.revenue)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

import { useEffect, useMemo, useState } from "react";
import { AdminAppSidebar } from "@/components/admin-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  CheckCircle2,
  Clock3,
  EllipsisVertical,
  Moon,
  PackageCheck,
  ShoppingCart,
  Sun,
  XCircle,
} from "lucide-react";

type Theme = "dark" | "light";
type OrderStatus = "Pending" | "Accepted" | "Rejected";

type OrderRecord = {
  id: number;
  store: string;
  product: string;
  quantity: string;
  date: string;
  status: OrderStatus;
};

const orders: OrderRecord[] = [
  {
    id: 1,
    store: "Sharma Medical Store",
    product: "Paracetamol 500mg",
    quantity: "200 units",
    date: "2026-07-10",
    status: "Pending",
  },
  {
    id: 2,
    store: "MedPlus Central",
    product: "Vitamin D3 Softgel",
    quantity: "120 units",
    date: "2026-07-11",
    status: "Accepted",
  },
  {
    id: 3,
    store: "City Care Pharmacy",
    product: "Cough Syrup 100ml",
    quantity: "80 units",
    date: "2026-07-12",
    status: "Rejected",
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN");

const getStatusClassName = (status: OrderStatus) => {
  if (status === "Accepted") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
  }

  if (status === "Rejected") {
    return "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300";
  }

  return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });

  const isDark = theme === "dark";

  const summary = useMemo(
    () => ({
      accepted: orders.filter((order) => order.status === "Accepted").length,
      pending: orders.filter((order) => order.status === "Pending").length,
      rejected: orders.filter((order) => order.status === "Rejected").length,
      total: orders.length,
    }),
    [],
  );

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
                  <BreadcrumbLink href="/admin-dashboard">
                    BISUPPLY
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Requests</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <button
            type="button"
            aria-label="Toggle theme"
            aria-pressed={isDark}
            onClick={toggleTheme}
            className={`grid size-10 place-items-center rounded-lg border transition ${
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
            <section className="grid auto-rows-min gap-4 md:grid-cols-4">
              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Total Orders
                    </h4>
                    <ShoppingCart className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(summary.total)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Current queue
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Pending
                    </h4>
                    <Clock3 className="size-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(summary.pending)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Awaiting decision
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Accepted
                    </h4>
                    <CheckCircle2 className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(summary.accepted)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Ready to fulfill
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Rejected
                    </h4>
                    <XCircle className="size-5 text-red-500" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(summary.rejected)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Closed requests
                    </p>
                  </div>
                </div>
              </article>
            </section>

            <section className="min-h-[560px] rounded-xl bg-muted/50">
              <div className="flex items-center justify-between gap-3 p-5">
                <div>
                  <h4 className="text-lg font-semibold">Order Requests</h4>
                  <p className="text-sm text-muted-foreground">
                    Store orders and fulfillment status
                  </p>
                </div>
                <PackageCheck className="size-5 text-primary" />
              </div>

              <div className="overflow-x-auto px-5 pb-5">
                <table className="w-full min-w-[760px] overflow-hidden rounded-xl text-left text-sm">
                  <thead className="border-y bg-background/70 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">No.</th>
                      <th className="px-4 py-3 font-medium">Store</th>
                      <th className="px-4 py-3 font-medium">Product</th>
                      <th className="px-4 py-3 font-medium">Quantity</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 text-center font-medium">
                        Status
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y bg-background/40">
                    {orders.map((order, index) => (
                      <tr
                        className="transition-colors hover:bg-background/70"
                        key={order.id}
                      >
                        <td className="px-4 py-4 text-muted-foreground">
                          {String(index + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-4 font-medium">{order.store}</td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {order.product}
                        </td>
                        <td className="px-4 py-4">{order.quantity}</td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {order.date}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusClassName(
                              order.status,
                            )}`}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Open actions for ${order.store}`}
                              >
                                <EllipsisVertical className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              <DropdownMenuLabel>
                                Order actions
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem>Accept order</DropdownMenuItem>
                              <DropdownMenuItem>Reject order</DropdownMenuItem>
                              <DropdownMenuItem>View details</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

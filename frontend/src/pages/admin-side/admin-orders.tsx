import { useEffect, useState } from "react";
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

import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Moon, PackageCheck, Sun } from "lucide-react";

type Theme = "dark" | "light";
type OrderStatus = "Pending" | "Accepted" | "Rejected";

type OrderRecord = {
  id: string;
  store: string;
  product: string;
  quantity: string;
  date: string;
  status: OrderStatus;
};

const orders: OrderRecord[] = [
  {
    id: "g2b3d4b3s4s3sd1fs24",
    store: "Sharma Medical Store",
    product: "Paracetamol 500mg",
    quantity: "200 units",
    date: "2026-07-10",
    status: "Pending",
  },
  {
    id: "a2f3g43q1z5k8l4",
    store: "MedPlus Central",
    product: "Vitamin D3 Softgel",
    quantity: "120 units",
    date: "2026-07-11",
    status: "Accepted",
  },
  {
    id: "b3s4s3s3g43q1",
    store: "City Care Pharmacy",
    product: "Cough Syrup 100ml",
    quantity: "80 units",
    date: "2026-07-12",
    status: "Rejected",
  },
];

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
                  <BreadcrumbPage>Orders</BreadcrumbPage>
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
            <section className="min-h-[200px] rounded-xl bg-muted/50"></section>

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
                      <th className="px-4 py-3 font-medium">Bill No.</th>
                      <th className="px-4 py-3 font-medium">Store</th>
                      <th className="px-4 py-3 font-medium">Line Items</th>
                      <th className="px-4 py-3 font-medium">Total</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-center font-medium">
                        View Pdf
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
                          {order.id}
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
                        <td className="px-4 py-4 text-center">
                          <Button>View PDF</Button>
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

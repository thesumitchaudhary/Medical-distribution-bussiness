import { useEffect, useMemo, useState } from "react";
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
  Download,
  EllipsisVertical,
  IndianRupee,
  Moon,
  ReceiptText,
  Sun,
} from "lucide-react";

type Theme = "dark" | "light";
type BillStatus = "Generated" | "Due" | "Paid";

type BillRecord = {
  id: string;
  items: number;
  total: number;
  date: string;
  dueDate: string;
  status: BillStatus;
};

const bills: BillRecord[] = [
  {
    id: "BIS-2026-0007",
    items: 2,
    total: 10500,
    date: "2026-06-25",
    dueDate: "2026-07-10",
    status: "Generated",
  },
  {
    id: "BIS-2026-0008",
    items: 4,
    total: 4240,
    date: "2026-07-12",
    dueDate: "2026-07-25",
    status: "Due",
  },
  {
    id: "BIS-2026-0006",
    items: 3,
    total: 3890,
    date: "2026-06-05",
    dueDate: "2026-06-20",
    status: "Paid",
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN");
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  style: "currency",
  currency: "INR",
});

const getBillStatusClassName = (status: BillStatus) => {
  if (status === "Paid") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
  }

  if (status === "Due") {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
  }

  return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300";
};

const getBillStatusIcon = (status: BillStatus) => {
  if (status === "Paid") return <CheckCircle2 className="size-3.5" />;
  if (status === "Due") return <Clock3 className="size-3.5" />;
  return <ReceiptText className="size-3.5" />;
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });

  const isDark = theme === "dark";

  const summary = useMemo(() => {
    const totalBilled = bills.reduce((sum, bill) => sum + bill.total, 0);
    const outstanding = bills
      .filter((bill) => bill.status !== "Paid")
      .reduce((sum, bill) => sum + bill.total, 0);
    const paid = bills
      .filter((bill) => bill.status === "Paid")
      .reduce((sum, bill) => sum + bill.total, 0);

    return {
      outstanding,
      paid,
      totalBilled,
      totalBills: bills.length,
    };
  }, []);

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
        <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center gap-2 border-b bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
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
                  <BreadcrumbPage>My Bill</BreadcrumbPage>
                </BreadcrumbItem>
                <BreadcrumbItem>
                  <BreadcrumbPage>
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
                      {isDark ? (
                        <Sun className="size-5" />
                      ) : (
                        <Moon className="size-5" />
                      )}
                    </button>
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-muted/20">
          <section className="border-b bg-background px-4 py-5 lg:px-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Billing workspace
                </p>
                <h1 className="text-2xl font-semibold text-foreground">
                  My Bill
                </h1>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 xl:min-w-[620px] xl:grid-cols-4">
                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Bills
                    </span>
                    <ReceiptText className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {numberFormatter.format(summary.totalBills)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Total
                    </span>
                    <IndianRupee className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {currencyFormatter.format(summary.totalBilled)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Outstanding
                    </span>
                    <Clock3 className="size-4 text-amber-500" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {currencyFormatter.format(summary.outstanding)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Paid
                    </span>
                    <CheckCircle2 className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {currencyFormatter.format(summary.paid)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-background p-4 lg:p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Billing History</h2>
                <p className="text-sm text-muted-foreground">
                  Generated invoices and payment status
                </p>
              </div>

              <Button type="button" variant="outline">
                <Download className="size-4" />
                Export Bills
              </Button>
            </div>

            <div className="overflow-hidden rounded-lg border">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Bill No.</th>
                      <th className="px-4 py-3 font-medium">Items</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Due Date</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Total
                      </th>
                      <th className="px-4 py-3 text-center font-medium">
                        Status
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {bills.map((bill) => (
                      <tr
                        className="transition-colors hover:bg-muted/40"
                        key={bill.id}
                      >
                        <td className="px-4 py-4 font-medium">{bill.id}</td>
                        <td className="px-4 py-4">
                          {numberFormatter.format(bill.items)} items
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {bill.date}
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {bill.dueDate}
                        </td>
                        <td className="px-4 py-4 text-right font-medium">
                          {currencyFormatter.format(bill.total)}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getBillStatusClassName(
                              bill.status,
                            )}`}
                          >
                            {getBillStatusIcon(bill.status)}
                            {bill.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Open actions for ${bill.id}`}
                              >
                                <EllipsisVertical className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                              <DropdownMenuLabel>Bill actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem>View bill</DropdownMenuItem>
                              <DropdownMenuItem>Download PDF</DropdownMenuItem>
                              <DropdownMenuItem disabled={bill.status === "Paid"}>
                                Mark as paid
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

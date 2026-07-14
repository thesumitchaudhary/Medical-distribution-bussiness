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
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Building2,
  CircleDollarSign,
  EllipsisVertical,
  MapPin,
  Moon,
  Phone,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Store,
  Sun,
  UserRound,
} from "lucide-react";

type Theme = "dark" | "light";
type StoreStatus = "Active" | "Review" | "Paused";

type StoreRecord = {
  id: number;
  storeName: string;
  ownerName: string;
  ownerNumber: string;
  address: string;
  bill: number;
  sales: number;
  status: StoreStatus;
  lastOrder: string;
};

const stores: StoreRecord[] = [
  {
    id: 1,
    storeName: "Sharma Medical Store",
    ownerName: "Ramesh Sharma",
    ownerNumber: "9876543210",
    address: "12 Gandhi Nagar, Jaipur",
    bill: 10000,
    sales: 4,
    status: "Active",
    lastOrder: "2026-07-10",
  },
  {
    id: 2,
    storeName: "MedPlus Central",
    ownerName: "Kavita Mehra",
    ownerNumber: "9823411098",
    address: "45 MI Road, Jaipur",
    bill: 18600,
    sales: 9,
    status: "Active",
    lastOrder: "2026-07-12",
  },
  {
    id: 3,
    storeName: "City Care Pharmacy",
    ownerName: "Amit Verma",
    ownerNumber: "9765008842",
    address: "8 Civil Lines, Ajmer",
    bill: 7200,
    sales: 3,
    status: "Review",
    lastOrder: "2026-07-08",
  },
  {
    id: 4,
    storeName: "HealthFirst Chemist",
    ownerName: "Neha Jain",
    ownerNumber: "9898012345",
    address: "21 Tonk Road, Jaipur",
    bill: 0,
    sales: 0,
    status: "Paused",
    lastOrder: "2026-06-26",
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN");
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  style: "currency",
  currency: "INR",
});

const getStatusClassName = (status: StoreStatus) => {
  if (status === "Active") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
  }

  if (status === "Review") {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
  }

  return "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300";
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | StoreStatus>("All");

  const isDark = theme === "dark";

  const stats = useMemo(() => {
    const activeStores = stores.filter((storeItem) => storeItem.status === "Active");
    const totalBill = stores.reduce((sum, storeItem) => sum + storeItem.bill, 0);
    const totalSales = stores.reduce(
      (sum, storeItem) => sum + storeItem.sales,
      0,
    );

    return {
      activeStores: activeStores.length,
      totalBill,
      totalSales,
      totalStores: stores.length,
    };
  }, []);

  const filteredStores = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();

    return stores.filter((storeItem) => {
      const matchesSearch =
        !searchTerm ||
        storeItem.storeName.toLowerCase().includes(searchTerm) ||
        storeItem.ownerName.toLowerCase().includes(searchTerm) ||
        storeItem.address.toLowerCase().includes(searchTerm);

      const matchesStatus =
        statusFilter === "All" || storeItem.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [query, statusFilter]);

  const topStores = useMemo(
    () =>
      [...stores]
        .sort((firstStore, secondStore) => secondStore.bill - firstStore.bill)
        .slice(0, 3),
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
                  <BreadcrumbLink href="/admin-dashboard">
                    BISUPPLY
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Stores</BreadcrumbPage>
                </BreadcrumbItem>
                <BreadcrumbItem>
                  <BreadcrumbPage>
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

        <main className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-xl bg-muted/50 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Store network
                </p>
                <h1 className="text-2xl font-semibold text-foreground">
                  Store Directory
                </h1>
              </div>

              <Button type="button" size="lg" className="w-full sm:w-fit">
                <Plus className="size-4" />
                Add Store
              </Button>
            </section>

            <section className="grid auto-rows-min gap-4 md:grid-cols-2 xl:grid-cols-4">
              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Total Stores
                    </h4>
                    <Store className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(stats.totalStores)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Registered locations
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Active Stores
                    </h4>
                    <Building2 className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(stats.activeStores)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Open for orders
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Total Bill
                    </h4>
                    <CircleDollarSign className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {currencyFormatter.format(stats.totalBill)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Current receivables
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Sales Count
                    </h4>
                    <ShoppingBag className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(stats.totalSales)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Recorded sales
                    </p>
                  </div>
                </div>
              </article>
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-h-[560px] rounded-xl bg-muted/50">
                <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h4 className="text-lg font-semibold">Store Directory</h4>
                    <p className="text-sm text-muted-foreground">
                      {filteredStores.length} of {stores.length} stores
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative w-full sm:w-72">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={query}
                        placeholder="Search store"
                        className="pl-9"
                        aria-label="Search store"
                        onChange={(event) => setQuery(event.target.value)}
                      />
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className="justify-between sm:w-36"
                        >
                          {statusFilter}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuLabel>Filter status</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {(["All", "Active", "Review", "Paused"] as const).map(
                          (status) => (
                            <DropdownMenuItem
                              key={status}
                              onSelect={() => setStatusFilter(status)}
                            >
                              {status}
                            </DropdownMenuItem>
                          ),
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="overflow-x-auto px-5 pb-5">
                  <table className="w-full min-w-[980px] overflow-hidden rounded-xl text-left text-sm">
                    <thead className="border-y bg-background/70 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Store</th>
                        <th className="px-4 py-3 font-medium">Owner</th>
                        <th className="px-4 py-3 font-medium">Contact</th>
                        <th className="px-4 py-3 font-medium">Address</th>
                        <th className="px-4 py-3 text-right font-medium">
                          Bill
                        </th>
                        <th className="px-4 py-3 text-center font-medium">
                          Sales
                        </th>
                        <th className="px-4 py-3 text-center font-medium">
                          Status
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y bg-background/40">
                      {filteredStores.map((storeItem) => (
                        <tr
                          className="transition-colors hover:bg-background/70"
                          key={storeItem.id}
                        >
                          <td className="px-4 py-4">
                            <div className="font-medium text-foreground">
                              {storeItem.storeName}
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">
                              Last order {storeItem.lastOrder}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="inline-flex items-center gap-2">
                              <UserRound className="size-4 text-muted-foreground" />
                              {storeItem.ownerName}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="inline-flex items-center gap-2 text-muted-foreground">
                              <Phone className="size-4" />
                              {storeItem.ownerNumber}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="inline-flex max-w-60 items-center gap-2 text-muted-foreground">
                              <MapPin className="size-4 shrink-0" />
                              <span className="truncate">
                                {storeItem.address}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right font-medium">
                            {currencyFormatter.format(storeItem.bill)}
                          </td>
                          <td className="px-4 py-4 text-center">
                            {numberFormatter.format(storeItem.sales)}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusClassName(
                                storeItem.status,
                              )}`}
                            >
                              {storeItem.status}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Open actions for ${storeItem.storeName}`}
                                >
                                  <EllipsisVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuLabel>
                                  Store actions
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem>View details</DropdownMenuItem>
                                <DropdownMenuItem>Edit store</DropdownMenuItem>
                                <DropdownMenuItem>Record payment</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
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
                      <h4 className="text-lg font-semibold">Top Stores</h4>
                      <p className="text-sm text-muted-foreground">
                        By billing amount
                      </p>
                    </div>
                    <ReceiptText className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-3">
                    {topStores.map((storeItem, index) => (
                      <div
                        className="rounded-xl border border-border/60 bg-background/60 p-4"
                        key={storeItem.id}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {storeItem.storeName}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {numberFormatter.format(storeItem.sales)} sales
                            </p>
                          </div>
                          <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
                            #{index + 1}
                          </span>
                        </div>
                        <p className="mt-4 text-xl font-semibold">
                          {currencyFormatter.format(storeItem.bill)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 p-5">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-semibold">Billing Health</h4>
                      <p className="text-sm text-muted-foreground">
                        Current collection snapshot
                      </p>
                    </div>
                    <CircleDollarSign className="size-5 text-primary" />
                  </div>

                  <div className="grid gap-4">
                    <div>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Collected</span>
                        <span className="font-medium">72%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-background">
                        <span className="block h-full w-[72%] rounded-full bg-primary" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                        <p className="text-sm text-muted-foreground">
                          Outstanding
                        </p>
                        <p className="mt-2 font-semibold">
                          {currencyFormatter.format(stats.totalBill)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                        <p className="text-sm text-muted-foreground">
                          Avg. bill
                        </p>
                        <p className="mt-2 font-semibold">
                          {currencyFormatter.format(
                            stats.totalBill / stats.totalStores,
                          )}
                        </p>
                      </div>
                    </div>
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

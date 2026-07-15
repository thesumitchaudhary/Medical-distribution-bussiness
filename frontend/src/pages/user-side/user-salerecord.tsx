import { useEffect, useMemo, useState, type FormEvent } from "react";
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
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  CalendarDays,
  EllipsisVertical,
  IndianRupee,
  Moon,
  PackageCheck,
  ReceiptText,
  ShoppingCart,
  Sun,
  Trash2,
} from "lucide-react";

type Theme = "dark" | "light";

type Product = {
  id: string;
  name: string;
  unitPrice: number;
  stock: number;
};

type SaleRecord = {
  id: number;
  productId: string;
  product: string;
  quantity: number;
  unitPrice: number;
  date: string;
};

const products: Product[] = [
  {
    id: "paracetamol-500",
    name: "Paracetamol 500mg",
    unitPrice: 12,
    stock: 2000,
  },
  {
    id: "amoxicillin-250",
    name: "Amoxicillin 250mg",
    unitPrice: 45,
    stock: 640,
  },
  {
    id: "cetirizine-10",
    name: "Cetirizine 10mg",
    unitPrice: 8,
    stock: 900,
  },
  {
    id: "pantoprazole-40",
    name: "Pantoprazole 40mg",
    unitPrice: 32,
    stock: 520,
  },
  {
    id: "vitamin-d3-60k",
    name: "Vitamin D3 60K",
    unitPrice: 120,
    stock: 140,
  },
];

const initialSales: SaleRecord[] = [
  {
    id: 1,
    productId: "vitamin-d3-60k",
    product: "Vitamin D3 60K",
    quantity: 6,
    unitPrice: 120,
    date: "2026-06-26",
  },
  {
    id: 2,
    productId: "amoxicillin-250",
    product: "Amoxicillin 250mg",
    quantity: 8,
    unitPrice: 45,
    date: "2026-06-29",
  },
  {
    id: 3,
    productId: "paracetamol-500",
    product: "Paracetamol 500mg",
    quantity: 40,
    unitPrice: 12,
    date: "2026-07-14",
  },
  {
    id: 4,
    productId: "cetirizine-10",
    product: "Cetirizine 10mg",
    quantity: 10,
    unitPrice: 8,
    date: "2026-07-14",
  },
];

const todayDate = "2026-07-14";

const numberFormatter = new Intl.NumberFormat("en-IN");
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  style: "currency",
  currency: "INR",
});

const getSaleTotal = (sale: SaleRecord) => sale.quantity * sale.unitPrice;

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });
  const [sales, setSales] = useState<SaleRecord[]>(initialSales);
  const [selectedProductId, setSelectedProductId] = useState(products[0].id);
  const [quantity, setQuantity] = useState("");

  const isDark = theme === "dark";

  const selectedProduct = useMemo(
    () =>
      products.find((product) => product.id === selectedProductId) ??
      products[0],
    [selectedProductId],
  );

  const saleQuantity = Number(quantity);
  const saleAmount =
    Number.isFinite(saleQuantity) && saleQuantity > 0
      ? saleQuantity * selectedProduct.unitPrice
      : 0;

  const summary = useMemo(() => {
    const totalRevenue = sales.reduce((sum, sale) => sum + getSaleTotal(sale), 0);
    const todaySales = sales.filter((sale) => sale.date === todayDate);
    const averageSale = sales.length > 0 ? totalRevenue / sales.length : 0;

    return {
      averageSale,
      todayCount: todaySales.length,
      todayRevenue: todaySales.reduce((sum, sale) => sum + getSaleTotal(sale), 0),
      totalRevenue,
      totalSales: sales.length,
    };
  }, [sales]);

  const submitSale = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!Number.isFinite(saleQuantity) || saleQuantity <= 0) {
      return;
    }

    const nextSale: SaleRecord = {
      id: Date.now(),
      productId: selectedProduct.id,
      product: selectedProduct.name,
      quantity: saleQuantity,
      unitPrice: selectedProduct.unitPrice,
      date: new Date().toISOString().slice(0, 10),
    };

    setSales((currentSales) => [nextSale, ...currentSales]);
    setQuantity("");
  };

  const deleteSale = (saleId: number) => {
    setSales((currentSales) => currentSales.filter((sale) => sale.id !== saleId));
  };

  const duplicateSale = (sale: SaleRecord) => {
    setSelectedProductId(sale.productId);
    setQuantity(String(sale.quantity));
  };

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
                  <BreadcrumbPage>Record Sale</BreadcrumbPage>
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
                  Sales workspace
                </p>
                <h1 className="text-2xl font-semibold text-foreground">
                  Record Sale
                </h1>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 xl:min-w-[620px] xl:grid-cols-4">
                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Total Sales
                    </span>
                    <ReceiptText className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {numberFormatter.format(summary.totalSales)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Revenue
                    </span>
                    <IndianRupee className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {currencyFormatter.format(summary.totalRevenue)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Avg. Sale
                    </span>
                    <ShoppingCart className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {currencyFormatter.format(summary.averageSale)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Today
                    </span>
                    <CalendarDays className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {currencyFormatter.format(summary.todayRevenue)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="grid min-h-[calc(100vh-8.25rem)] lg:grid-cols-[380px_minmax(0,1fr)]">
            <aside className="border-b bg-background p-4 lg:border-b-0 lg:border-r lg:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">New Sale</h2>
                  <p className="text-sm text-muted-foreground">
                    Select an item and record quantity sold.
                  </p>
                </div>
                <PackageCheck className="size-5 text-primary" />
              </div>

              <form className="grid gap-4" onSubmit={submitSale}>
                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-muted-foreground"
                    htmlFor="product"
                  >
                    Product
                  </label>
                  <select
                    id="product"
                    value={selectedProductId}
                    onChange={(event) =>
                      setSelectedProductId(event.target.value)
                    }
                    className="h-9 w-full rounded-lg border border-input bg-input/30 px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-muted-foreground"
                    htmlFor="quantity"
                  >
                    Quantity
                  </label>
                  <Input
                    id="quantity"
                    min="1"
                    type="number"
                    value={quantity}
                    placeholder="e.g. 10"
                    onChange={(event) => setQuantity(event.target.value)}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-muted-foreground"
                    htmlFor="sale-amount"
                  >
                    Sale Amount
                  </label>
                  <Input
                    id="sale-amount"
                    value={currencyFormatter.format(saleAmount)}
                    readOnly
                  />
                </div>

                <div className="rounded-lg border bg-muted/30 p-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Unit price</span>
                    <span className="font-medium">
                      {currencyFormatter.format(selectedProduct.unitPrice)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Available</span>
                    <span className="font-medium">
                      {numberFormatter.format(selectedProduct.stock)} units
                    </span>
                  </div>
                </div>

                <Button type="submit" size="lg" className="w-full">
                  <ShoppingCart className="size-4" />
                  Record Sale
                </Button>
              </form>
            </aside>

            <section className="bg-background p-4 lg:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Sales History</h2>
                  <p className="text-sm text-muted-foreground">
                    {sales.length} recorded transactions
                  </p>
                </div>
                <ReceiptText className="size-5 text-primary" />
              </div>

              <div className="overflow-hidden rounded-lg border">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">Quantity</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 text-right font-medium">
                          Unit Price
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Total
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {sales.map((sale) => (
                        <tr
                          className="transition-colors hover:bg-muted/40"
                          key={sale.id}
                        >
                          <td className="px-4 py-4 font-medium">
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
                          <td className="px-4 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Open actions for ${sale.product}`}
                                >
                                  <EllipsisVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuLabel>Sale actions</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={() => duplicateSale(sale)}
                                >
                                  Duplicate sale
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => deleteSale(sale.id)}
                                >
                                  <Trash2 className="size-4" />
                                  Delete sale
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
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

import { useEffect, useMemo, useState, type FormEvent } from "react";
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
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  EllipsisVertical,
  IndianRupee,
  Moon,
  PackageCheck,
  PackagePlus,
  Search,
  Sun,
  Warehouse,
} from "lucide-react";
import {
  AddMedicine,
  ShowStock,
  type ShowStockResponse,
  type StockMedicineResponse,
} from "../../services/admin-api";
import { useMutation, useQuery } from "@tanstack/react-query";

type Theme = "dark" | "light";
type StockStatus = "In stock" | "Low stock" | "Critical";

type InventoryItem = {
  id: number | string;
  product: string;
  quantity: number;
  price: number;
  reorderPoint: number;
  updatedAt: string;
};

type ProductForm = {
  product: string;
  quantity: string;
  price: string;
};

const initialInventory: InventoryItem[] = [];

const numberFormatter = new Intl.NumberFormat("en-IN");
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  style: "currency",
  currency: "INR",
});

const getStockStatus = (item: InventoryItem): StockStatus => {
  if (item.quantity <= Math.round(item.reorderPoint * 0.35)) {
    return "Critical";
  }

  if (item.quantity <= item.reorderPoint) {
    return "Low stock";
  }

  return "In stock";
};

const getStatusClassName = (status: StockStatus) => {
  if (status === "Critical") {
    return "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300";
  }

  if (status === "Low stock") {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
  }

  return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
};

const formatStockDate = (value?: string) => {
  if (!value) {
    return new Date().toISOString().slice(0, 10);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
};

const mapStockToInventoryItem = (
  stock: StockMedicineResponse,
): InventoryItem => {
  const quantity = stock.quantity;

  return {
    id: stock.id,
    product: stock.productName ?? "Unnamed product",
    quantity,
    price: stock.price,
    reorderPoint: Math.max(50, Math.round(quantity * 0.25)),
    updatedAt: formatStockDate(stock.updatedAt ?? stock.createdAt),
  };
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<ProductForm>({
    product: "",
    quantity: "",
    price: "",
  });
  const showStockQuery = useQuery<ShowStockResponse>({
    queryKey: ["admin", "stock"],
    queryFn: () => ShowStock(),
  });

  const isDark = theme === "dark";

  const summary = useMemo(() => {
    const totalQuantity = inventory.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );
    const stockValue = inventory.reduce(
      (sum, item) => sum + item.quantity * item.price,
      0,
    );
    const lowStockCount = inventory.filter(
      (item) => getStockStatus(item) !== "In stock",
    ).length;

    return {
      totalQuantity,
      stockValue,
      lowStockCount,
      skuCount: inventory.length,
    };
  }, [inventory]);

  const stockLevels = useMemo(() => {
    const highestQuantity = Math.max(
      ...inventory.map((item) => item.quantity),
      1,
    );

    return inventory
      .map((item) => ({
        ...item,
        level: Math.max(8, Math.round((item.quantity / highestQuantity) * 100)),
        status: getStockStatus(item),
      }))
      .sort((firstItem, secondItem) => firstItem.quantity - secondItem.quantity)
      .slice(0, 5);
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();

    if (!searchTerm) return inventory;

    return inventory.filter((item) =>
      item.product.toLowerCase().includes(searchTerm),
    );
  }, [inventory, query]);

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  const updateFormField = (field: keyof ProductForm, value: string) => {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  };

  const addMedicineMutation = useMutation({
    mutationFn: AddMedicine,
    onSuccess: (response, variables) => {
      if (!response.success) {
        return;
      }

      const product = response.data.productName ?? variables.productName;
      const quantity = response.data.quantity;
      const price = response.data.price;
      const normalizedProduct = product.toLowerCase();
      const updatedAt = new Date().toISOString().slice(0, 10);

      setInventory((currentInventory) => {
        const existingProduct = currentInventory.find(
          (item) => item.product.toLowerCase() === normalizedProduct,
        );

        if (existingProduct) {
          return currentInventory.map((item) =>
            item.id === existingProduct.id
              ? {
                  ...item,
                  quantity: item.quantity + quantity,
                  price,
                  updatedAt,
                }
              : item,
          );
        }

        return [
          {
            id: response.data.id,
            product,
            quantity,
            price,
            reorderPoint: Math.max(50, Math.round(quantity * 0.25)),
            updatedAt,
          },
          ...currentInventory,
        ];
      });

      setForm({
        product: "",
        quantity: "",
        price: "",
      });
    },
  });

  const restockProduct = (productId: InventoryItem["id"], amount: number) => {
    setInventory((currentInventory) =>
      currentInventory.map((item) =>
        item.id === productId
          ? {
              ...item,
              quantity: item.quantity + amount,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : item,
      ),
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const product = form.product.trim();
    const quantity = Number(form.quantity);
    const price = Number(form.price);

    if (
      !product ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return;
    }

    addMedicineMutation.mutate({
      productName: product,
      quantity,
      price,
    });
  };

  useEffect(() => {
    const stockResponse = showStockQuery.data;

    if (!stockResponse?.success) {
      return;
    }

    setInventory(stockResponse.data.map(mapStockToInventoryItem));
  }, [showStockQuery.data]);

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", isDark);
  }, [theme, isDark]);

  const attentionLabel = summary.lowStockCount === 1 ? "product" : "products";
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
                  <BreadcrumbPage>Inventory</BreadcrumbPage>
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
                      Active SKUs
                    </h4>
                    <PackageCheck className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(summary.skuCount)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Current catalog
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Total Qty
                    </h4>
                    <ClipboardList className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(summary.totalQuantity)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Warehouse units
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Stock Value
                    </h4>
                    <IndianRupee className="size-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {currencyFormatter.format(summary.stockValue)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Inventory worth
                    </p>
                  </div>
                </div>
              </article>

              <article className="aspect-video rounded-xl bg-muted/50 p-5">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-medium text-muted-foreground">
                      Needs Attention
                    </h4>
                    <AlertTriangle className="size-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-3xl font-semibold leading-none">
                      {numberFormatter.format(summary.lowStockCount)}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {attentionLabel} below threshold
                    </p>
                  </div>
                </div>
              </article>
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(320px,420px)_1fr]">
              <div className="rounded-xl bg-muted/50 p-5">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h4 className="text-lg font-semibold">
                    Add / Restock Product
                  </h4>
                  <PackagePlus className="size-5 text-primary" />
                </div>

                <form className="grid gap-4" onSubmit={handleSubmit}>
                  <div className="grid gap-2">
                    <label
                      className="text-sm font-medium text-muted-foreground"
                      htmlFor="product-name"
                    >
                      Product Name
                    </label>
                    <Input
                      id="product-name"
                      value={form.product}
                      placeholder="e.g. Medicine Name"
                      disabled={addMedicineMutation.isPending}
                      onChange={(event) =>
                        updateFormField("product", event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                    <div className="grid gap-2">
                      <label
                        className="text-sm font-medium text-muted-foreground"
                        htmlFor="product-quantity"
                      >
                        Quantity
                      </label>
                      <Input
                        id="product-quantity"
                        min="1"
                        type="number"
                        value={form.quantity}
                        placeholder="e.g. 200"
                        disabled={addMedicineMutation.isPending}
                        onChange={(event) =>
                          updateFormField("quantity", event.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="grid gap-2">
                      <label
                        className="text-sm font-medium text-muted-foreground"
                        htmlFor="product-price"
                      >
                        Price / Unit
                      </label>
                      <Input
                        id="product-price"
                        min="1"
                        type="number"
                        value={form.price}
                        placeholder="e.g. 95"
                        disabled={addMedicineMutation.isPending}
                        onChange={(event) =>
                          updateFormField("price", event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  {addMedicineMutation.isError ? (
                    <p className="text-sm text-red-600" role="alert">
                      Medicine stock was not added. Please try again.
                    </p>
                  ) : null}

                  {addMedicineMutation.isSuccess ? (
                    <p
                      className="text-sm text-emerald-600"
                      role="status"
                      aria-live="polite"
                    >
                      Medicine stock added successfully.
                    </p>
                  ) : null}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={addMedicineMutation.isPending}
                  >
                    <PackagePlus className="size-4" />
                    {addMedicineMutation.isPending
                      ? "Adding stock..."
                      : "Add to Stock"}
                  </Button>
                </form>
              </div>

              <div className="min-h-[360px] rounded-xl bg-muted/50 p-5">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-lg font-semibold">Stock Levels</h4>
                    <p className="text-sm text-muted-foreground">
                      Lowest quantities first
                    </p>
                  </div>
                  <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2 text-sm text-muted-foreground">
                    <Warehouse className="size-4 text-primary" />
                    {summary.totalQuantity.toLocaleString("en-IN")} units
                  </div>
                </div>

                <div className="grid gap-4">
                  {stockLevels.map((item) => (
                    <div className="grid gap-2" key={item.id}>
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
                            item.status === "In stock"
                              ? "bg-primary"
                              : "bg-amber-500"
                          }`}
                          style={{ width: `${item.level}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="min-h-[520px] rounded-xl bg-muted/50">
              <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h4 className="text-lg font-semibold">Inventory List</h4>
                  <p className="text-sm text-muted-foreground">
                    {showStockQuery.isPending
                      ? "Loading stock..."
                      : showStockQuery.isError
                        ? "Could not load stock"
                        : `${filteredInventory.length} of ${inventory.length} products`}
                  </p>
                </div>

                <div className="relative w-full lg:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    placeholder="Search product"
                    className="pl-9"
                    aria-label="Search product"
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
              </div>

              <div className="overflow-x-auto px-5 pb-5">
                <table className="w-full min-w-[820px] overflow-hidden rounded-xl text-left text-sm">
                  <thead className="border-y bg-background/70 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">No.</th>
                      <th className="px-4 py-3 font-medium">Product</th>
                      <th className="px-4 py-3 font-medium">Quantity</th>
                      <th className="px-4 py-3 font-medium">Price / Unit</th>
                      <th className="px-4 py-3 font-medium">Value</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y bg-background/40">
                    {filteredInventory.length === 0 ? (
                      <tr>
                        <td
                          className="px-4 py-8 text-center text-muted-foreground"
                          colSpan={7}
                        >
                          {showStockQuery.isPending
                            ? "Loading stock..."
                            : showStockQuery.isError
                              ? "Stock could not be loaded."
                              : "No stock available."}
                        </td>
                      </tr>
                    ) : (
                      filteredInventory.map((item, index) => {
                      const status = getStockStatus(item);

                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-background/70"
                        >
                          <td className="px-4 py-4 text-muted-foreground">
                            {String(index + 1).padStart(2, "0")}
                          </td>
                          <td className="px-4 py-4">
                            <div className="font-medium text-foreground">
                              {item.product}
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">
                              Updated {item.updatedAt}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            {numberFormatter.format(item.quantity)} units
                          </td>
                          <td className="px-4 py-4">
                            {currencyFormatter.format(item.price)}
                          </td>
                          <td className="px-4 py-4 font-medium">
                            {currencyFormatter.format(
                              item.quantity * item.price,
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusClassName(
                                status,
                              )}`}
                            >
                              {status === "In stock" ? (
                                <CheckCircle2 className="size-3.5" />
                              ) : (
                                <AlertTriangle className="size-3.5" />
                              )}
                              {status}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Open actions for ${item.product}`}
                                >
                                  <EllipsisVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel>
                                  Stock actions
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={() => restockProduct(item.id, 100)}
                                >
                                  Restock 100 units
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => restockProduct(item.id, 500)}
                                >
                                  Restock 500 units
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                      })
                    )}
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

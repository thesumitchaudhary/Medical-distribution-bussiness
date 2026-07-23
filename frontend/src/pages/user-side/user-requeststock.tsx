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
  CheckCircle2,
  Clock3,
  EllipsisVertical,
  IndianRupee,
  Moon,
  PackageCheck,
  PackagePlus,
  Send,
  Sun,
  XCircle,
} from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import {
  BuyMedicine,
  GetStoreOrders,
  GetAvailableMedicine,
  type AvailableMedicineResponse,
  type ShowOrderResponse,
  type StoreOrderResponse,
  type StoreOrderStatus,
} from "../../services/store-api";

type Theme = "dark" | "light";
type RequestStatus = "Pending" | "Approved" | "Rejected";

type Product = {
  id: string;
  name: string;
  unitPrice: number;
  availableUnits: number;
};

type StockRequest = {
  id: number | string;
  productId: string;
  product: string;
  quantity: number;
  unitPrice: number;
  date: string;
  status: RequestStatus;
};

const initialRequests: StockRequest[] = [
  {
    id: 1,
    productId: "paracetamol-500",
    product: "Paracetamol 500mg",
    quantity: 200,
    unitPrice: 12,
    date: "2026-06-29",
    status: "Pending",
  },
  {
    id: 2,
    productId: "cetirizine-10",
    product: "Cetirizine 10mg",
    quantity: 100,
    unitPrice: 8,
    date: "2026-07-08",
    status: "Approved",
  },
  {
    id: 3,
    productId: "amoxicillin-250",
    product: "Amoxicillin 250mg",
    quantity: 50,
    unitPrice: 46,
    date: "2026-07-10",
    status: "Rejected",
  },
];

const numberFormatter = new Intl.NumberFormat("en-IN");
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
  style: "currency",
  currency: "INR",
});

const getStatusClassName = (status: RequestStatus) => {
  if (status === "Approved") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
  }

  if (status === "Rejected") {
    return "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300";
  }

  return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
};

const getStatusIcon = (status: RequestStatus) => {
  if (status === "Approved") return <CheckCircle2 className="size-3.5" />;
  if (status === "Rejected") return <XCircle className="size-3.5" />;
  return <Clock3 className="size-3.5" />;
};

const mapOrderStatusToRequestStatus = (
  status: StoreOrderStatus,
): RequestStatus => {
  if (status === "REJECTED" || status === "CANCELLED") {
    return "Rejected";
  }

  if (status === "PENDING") {
    return "Pending";
  }

  return "Approved";
};

const mapOrdersToStockRequests = (
  orders: StoreOrderResponse[],
): StockRequest[] =>
  orders.flatMap((order) =>
    order.items.map((item) => ({
      id: item.id,
      productId: item.medicineId,
      product: item.medicine.medicineName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      date: order.createdAt.slice(0, 10),
      status: mapOrderStatusToRequestStatus(order.status),
    })),
  );

const getStoreErrorMessage = (
  error: unknown,
  fallbackMessage: string,
): string => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallbackMessage;
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });
  const [requests, setRequests] = useState<StockRequest[]>(initialRequests);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [formMessage, setFormMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isDark = theme === "dark";

  const showOrderQuery = useQuery<ShowOrderResponse>({
    queryKey: ["store", "orders"],
    queryFn: () => GetStoreOrders(),
  });

  const showMedicineQuery = useQuery<AvailableMedicineResponse>({
    queryKey: ["store", "available-medicine"],
    queryFn: () => GetAvailableMedicine(),
  });

  const products = useMemo<Product[]>(() => {
    const stockResponse = showMedicineQuery.data;

    if (!stockResponse?.success) {
      return [];
    }

    return stockResponse.data.map((medicine) => ({
      id: medicine.id,
      name: medicine.productName,
      unitPrice: medicine.price,
      availableUnits: medicine.quantity,
    }));
  }, [showMedicineQuery.data]);

  const selectedProduct = useMemo(
    () =>
      products.find((product) => product.id === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  const requestedQuantity = Number(quantity);
  const estimatedCost =
    selectedProduct &&
    Number.isFinite(requestedQuantity) &&
    requestedQuantity > 0
      ? requestedQuantity * selectedProduct.unitPrice
      : 0;

  const summary = useMemo(() => {
    const pendingRequests = requests.filter(
      (request) => request.status === "Pending",
    ).length;
    const approvedRequests = requests.filter(
      (request) => request.status === "Approved",
    ).length;
    const requestedUnits = requests.reduce(
      (sum, request) => sum + request.quantity,
      0,
    );
    const requestedValue = requests.reduce(
      (sum, request) => sum + request.quantity * request.unitPrice,
      0,
    );

    return {
      approvedRequests,
      pendingRequests,
      requestedUnits,
      requestedValue,
    };
  }, [requests]);

  const buyMedicineMutation = useMutation({
    mutationFn: BuyMedicine,
    onSuccess: (response, variables) => {
      if (!response.success) {
        setFormMessage({ type: "error", text: response.message });
        return;
      }

      const product =
        products.find((item) => item.id === variables.medicineId) ?? null;
      const nextRequest: StockRequest = {
        id: response.data.item.id,
        productId: variables.medicineId,
        product: product?.name ?? response.data.medicine.productName,
        quantity: response.data.item.quantity,
        unitPrice: response.data.item.unitPrice,
        date: new Date().toISOString().slice(0, 10),
        status: "Pending",
      };

      setRequests((currentRequests) => [nextRequest, ...currentRequests]);
      setQuantity("");
      setFormMessage({
        type: "success",
        text: `Order ${response.data.orderNumber} submitted successfully.`,
      });
      void showMedicineQuery.refetch();
    },
    onError: (error) => {
      setFormMessage({
        type: "error",
        text: getStoreErrorMessage(error, "Medicine order failed"),
      });
    },
  });

  const submitRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedProduct) {
      setFormMessage({ type: "error", text: "Select a medicine first" });
      return;
    }

    if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
      setFormMessage({ type: "error", text: "Enter a valid quantity" });
      return;
    }

    if (requestedQuantity > selectedProduct.availableUnits) {
      setFormMessage({
        type: "error",
        text: "Requested quantity is not available",
      });
      return;
    }

    buyMedicineMutation.mutate({
      medicineId: selectedProduct.id,
      quantity: requestedQuantity,
      unitPrice: selectedProduct.unitPrice,
      totalPrice: Number(
        (requestedQuantity * selectedProduct.unitPrice).toFixed(2),
      ),
    });
  };

  const cancelRequest = (requestId: StockRequest["id"]) => {
    setRequests((currentRequests) =>
      currentRequests.map((request) =>
        request.id === requestId
          ? {
              ...request,
              status: "Rejected",
            }
          : request,
      ),
    );
  };

  const duplicateRequest = (request: StockRequest) => {
    setSelectedProductId(request.productId);
    setQuantity(String(request.quantity));
  };

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark, theme]);

  useEffect(() => {
    if (showOrderQuery.data?.success) {
      setRequests(mapOrdersToStockRequests(showOrderQuery.data.data));
    }
  }, [showOrderQuery.data]);

  useEffect(() => {
    if (!selectedProductId && products.length > 0) {
      setSelectedProductId(products[0].id);
      return;
    }

    if (
      selectedProductId &&
      products.length > 0 &&
      products.every((product) => product.id !== selectedProductId)
    ) {
      setSelectedProductId(products[0].id);
    }
  }, [products, selectedProductId]);

  const subtleBorder = isDark ? "border-white/10" : "border-slate-200";
  const isSubmitting = buyMedicineMutation.isPending;
  const isProductSelectDisabled =
    showMedicineQuery.isLoading || products.length === 0 || isSubmitting;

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
                  <BreadcrumbPage>Request Stock</BreadcrumbPage>
                </BreadcrumbItem>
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

        <main className="flex-1 overflow-y-auto bg-muted/20">
          <section className="border-b bg-background px-4 py-5 lg:px-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Store stock workflow
                </p>
                <h1 className="text-2xl font-semibold text-foreground">
                  Request Stock
                </h1>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 xl:min-w-[620px] xl:grid-cols-4">
                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Pending
                    </span>
                    <Clock3 className="size-4 text-amber-500" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {numberFormatter.format(summary.pendingRequests)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Approved
                    </span>
                    <CheckCircle2 className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {numberFormatter.format(summary.approvedRequests)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Units
                    </span>
                    <PackageCheck className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {numberFormatter.format(summary.requestedUnits)}
                  </p>
                </div>

                <div className="rounded-lg border bg-muted/30 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Value
                    </span>
                    <IndianRupee className="size-4 text-primary" />
                  </div>
                  <p className="mt-2 text-xl font-semibold">
                    {currencyFormatter.format(summary.requestedValue)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="grid min-h-[calc(100vh-8.25rem)] lg:grid-cols-[380px_minmax(0,1fr)]">
            <aside className="border-b bg-background p-4 lg:border-b-0 lg:border-r lg:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">New Request</h2>
                  <p className="text-sm text-muted-foreground">
                    Select stock and submit it to admin.
                  </p>
                </div>
                <PackagePlus className="size-5 text-primary" />
              </div>

              <form className="grid gap-4" onSubmit={submitRequest}>
                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-muted-foreground"
                    htmlFor="product"
                  >
                    Product
                  </label>
                  <select
                    id="product"
                    disabled={isProductSelectDisabled}
                    value={selectedProductId}
                    onChange={(event) => {
                      setSelectedProductId(event.target.value);
                      setFormMessage(null);
                    }}
                    className="h-9 w-full rounded-lg border border-input bg-input/30 px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {products.length === 0 ? (
                      <option value="">
                        {showMedicineQuery.isLoading
                          ? "Loading medicines..."
                          : "No medicines available"}
                      </option>
                    ) : (
                      products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))
                    )}
                  </select>
                  {showMedicineQuery.isError ? (
                    <p className="text-xs font-medium text-red-600">
                      Could not load available medicines.
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-muted-foreground"
                    htmlFor="quantity"
                  >
                    Quantity (units)
                  </label>
                  <Input
                    id="quantity"
                    min="1"
                    type="number"
                    value={quantity}
                    placeholder="e.g. 100"
                    disabled={!selectedProduct || isSubmitting}
                    onChange={(event) => {
                      setQuantity(event.target.value);
                      setFormMessage(null);
                    }}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <label
                    className="text-sm font-medium text-muted-foreground"
                    htmlFor="estimated-cost"
                  >
                    Estimated Cost
                  </label>
                  <Input
                    id="estimated-cost"
                    value={currencyFormatter.format(estimatedCost)}
                    readOnly
                  />
                </div>

                <div className="rounded-lg border bg-muted/30 p-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Unit price</span>
                    <span className="font-medium">
                      {currencyFormatter.format(selectedProduct?.unitPrice ?? 0)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Warehouse stock
                    </span>
                    <span className="font-medium">
                      {numberFormatter.format(
                        selectedProduct?.availableUnits ?? 0,
                      )}{" "}
                      units
                    </span>
                  </div>
                </div>

                {formMessage ? (
                  <div
                    className={`rounded-lg border p-3 text-sm font-medium ${
                      formMessage.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {formMessage.text}
                  </div>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={!selectedProduct || isSubmitting}
                >
                  <Send className="size-4" />
                  {isSubmitting ? "Submitting..." : "Submit Request"}
                </Button>
              </form>
            </aside>

            <section className="bg-background p-4 lg:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Request History</h2>
                  <p className="text-sm text-muted-foreground">
                    {requests.length} stock requests
                  </p>
                </div>
                <PackageCheck className="size-5 text-primary" />
              </div>

              <div className="overflow-hidden rounded-lg border">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-sm">
                    <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">Quantity</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 text-right font-medium">
                          Estimated Cost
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
                      {requests.map((request) => (
                        <tr
                          className="transition-colors hover:bg-muted/40"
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
                          <td className="px-4 py-4 text-right font-medium">
                            {currencyFormatter.format(
                              request.quantity * request.unitPrice,
                            )}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusClassName(
                                request.status,
                              )}`}
                            >
                              {getStatusIcon(request.status)}
                              {request.status}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Open actions for ${request.product}`}
                                >
                                  <EllipsisVertical className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuLabel>
                                  Request actions
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={() => duplicateRequest(request)}
                                >
                                  Duplicate request
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  disabled={request.status !== "Pending"}
                                  onSelect={() => cancelRequest(request.id)}
                                >
                                  Cancel request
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

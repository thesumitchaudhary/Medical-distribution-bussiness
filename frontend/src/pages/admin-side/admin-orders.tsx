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

import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { Moon, PackageCheck, Sun } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  generateBill,
  ShowStoreOrder,
  type GenerateBillParams,
  type GenerateBillResponse,
  type ShowStoreOrderResponse,
  type StoreOrderItemJoinResponse,
  type StoreOrderStatus,
} from "../../services/admin-api";

type Theme = "dark" | "light";
type OrderStatus = "Pending" | "Accepted" | "Rejected";

type OrderRecord = {
  id: string;
  orderId: string;
  store: string;
  product: string;
  quantity: string;
  date: string;
  status: OrderStatus;
};

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

const getStatusClassName = (status: OrderStatus) => {
  if (status === "Accepted") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300";
  }

  if (status === "Rejected") {
    return "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300";
  }

  return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300";
};

const mapOrderStatus = (status: StoreOrderStatus): OrderStatus => {
  if (status === "REJECTED" || status === "CANCELLED") {
    return "Rejected";
  }

  if (status === "PENDING") {
    return "Pending";
  }

  return "Accepted";
};

const mapAcceptedOrderItemsToRecords = (
  orderItems: StoreOrderItemJoinResponse[],
): OrderRecord[] => {
  const recordsByOrder = new Map<
    string,
    OrderRecord & {
      lineItems: string[];
    }
  >();

  for (const orderItem of orderItems) {
    const status = mapOrderStatus(orderItem.order.status);

    if (status !== "Accepted") {
      continue;
    }

    const existingRecord = recordsByOrder.get(orderItem.order.id);

    if (existingRecord) {
      existingRecord.lineItems.push(orderItem.medicine.medicineName);
      existingRecord.product = existingRecord.lineItems.join(", ");
      continue;
    }

    recordsByOrder.set(orderItem.order.id, {
      id: orderItem.order.orderNumber,
      orderId: orderItem.order.id,
      store: orderItem.order.store.storeName,
      product: orderItem.medicine.medicineName,
      quantity: currencyFormatter.format(orderItem.order.totalAmount),
      date: orderItem.order.createdAt.slice(0, 10),
      status,
      lineItems: [orderItem.medicine.medicineName],
    });
  }

  return Array.from(recordsByOrder.values(), ({ lineItems, ...record }) => ({
    ...record,
  }));
};

export default function Page() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  });
  const [generatingOrderId, setGeneratingOrderId] = useState<string | null>(
    null,
  );

  const isDark = theme === "dark";

  const billMutation = useMutation<
    GenerateBillResponse,
    unknown,
    GenerateBillParams
  >({
    mutationFn: (params) => generateBill<GenerateBillResponse>(params),
    onMutate: ({ orderId }) => {
      setGeneratingOrderId(orderId);
    },
    onSuccess: (response) => {
      if (response.success) {
        window.open(response.data.s3.url, "_blank", "noopener,noreferrer");
      }
    },
    onSettled: () => {
      setGeneratingOrderId(null);
    },
  });

  const { data, isLoading, isError } = useQuery<ShowStoreOrderResponse>({
    queryKey: ["orderdetails"],
    queryFn: () => ShowStoreOrder<ShowStoreOrderResponse>(),
  });

  const orders = useMemo<OrderRecord[]>(() => {
    if (!data?.success) {
      return [];
    }

    return mapAcceptedOrderItemsToRecords(data.data);
  }, [data]);

  const orderColumns: DataTableColumn<OrderRecord>[] = [
    {
      id: "id",
      header: "Bill No.",
      accessor: "id",
      className: "text-muted-foreground",
      sortable: true,
    },
    {
      id: "store",
      header: "Store",
      accessor: "store",
      className: "font-medium",
      sortable: true,
    },
    {
      id: "product",
      header: "Line Items",
      accessor: "product",
      className: "text-muted-foreground",
      sortable: true,
    },
    {
      id: "quantity",
      header: "Total",
      accessor: "quantity",
      sortable: true,
    },
    {
      id: "date",
      header: "Date",
      accessor: "date",
      className: "text-muted-foreground",
      sortable: true,
    },
    {
      id: "status",
      header: "Status",
      accessor: "status",
      className: "text-center",
      headerClassName: "text-center",
      cell: (order) => (
        <span
          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusClassName(
            order.status,
          )}`}
        >
          {order.status}
        </span>
      ),
      sortable: true,
    },
    {
      id: "pdf",
      header: "View Pdf",
      className: "text-center",
      headerClassName: "text-center",
      cell: (order) => {
        const isGenerating = generatingOrderId === order.orderId;

        return (
          <Button
            type="button"
            disabled={
              order.status !== "Accepted" ||
              (billMutation.isPending && !isGenerating)
            }
            onClick={() =>
              billMutation.mutate({
                orderId: order.orderId,
              })
            }
          >
            {isGenerating ? "Generating..." : "View PDF"}
          </Button>
        );
      },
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

              <DataTable
                className="px-5 pb-5"
                columns={orderColumns}
                data={orders}
                emptyMessage={
                  isLoading
                    ? "Loading accepted orders..."
                    : isError
                      ? "Could not load accepted orders"
                      : "No accepted orders found"
                }
                getRowKey={(order) => order.orderId}
                minWidth={760}
              />
            </section>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

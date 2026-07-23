import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type SortDirection = "asc" | "desc";
type SortValue = Date | number | string | null | undefined;
type DataTableVariant = "bordered" | "panel";

type DataTableSort = {
  columnId: string;
  direction: SortDirection;
};

export type DataTableColumn<TData> = {
  id: string;
  header: ReactNode;
  accessor?: keyof TData;
  cell?: (row: TData, index: number) => ReactNode;
  className?: string;
  headerClassName?: string;
  sortable?: boolean;
  sortValue?: (row: TData, index: number) => SortValue;
};

type DataTableProps<TData> = {
  columns: DataTableColumn<TData>[];
  data: TData[];
  emptyMessage?: string;
  getRowKey?: (row: TData, index: number) => string | number;
  minWidth?: number | string;
  className?: string;
  tableClassName?: string;
  headerClassName?: string;
  bodyClassName?: string;
  rowClassName?: string | ((row: TData, index: number) => string);
  variant?: DataTableVariant;
};

const formatCellValue = (value: unknown): ReactNode => {
  if (value === null || value === undefined) {
    return "";
  }

  if (value instanceof Date) {
    return value.toLocaleDateString();
  }

  if (
    typeof value === "number" ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return JSON.stringify(value);
};

const compareSortValues = (firstValue: SortValue, secondValue: SortValue) => {
  if (firstValue === null || firstValue === undefined) {
    return secondValue === null || secondValue === undefined ? 0 : 1;
  }

  if (secondValue === null || secondValue === undefined) {
    return -1;
  }

  const normalizedFirst =
    firstValue instanceof Date ? firstValue.getTime() : firstValue;
  const normalizedSecond =
    secondValue instanceof Date ? secondValue.getTime() : secondValue;

  if (
    typeof normalizedFirst === "number" &&
    typeof normalizedSecond === "number"
  ) {
    return normalizedFirst - normalizedSecond;
  }

  return String(normalizedFirst).localeCompare(String(normalizedSecond), "en", {
    numeric: true,
    sensitivity: "base",
  });
};

export const DataTable = <TData,>({
  columns,
  data,
  emptyMessage = "No data available",
  getRowKey,
  minWidth = 640,
  className,
  tableClassName,
  headerClassName,
  bodyClassName,
  rowClassName,
  variant = "panel",
}: DataTableProps<TData>) => {
  const [sort, setSort] = useState<DataTableSort | null>(null);

  const isBordered = variant === "bordered";

  const sortedData = useMemo(() => {
    if (!sort) {
      return data;
    }

    const sortColumn = columns.find((column) => column.id === sort.columnId);

    if (!sortColumn) {
      return data;
    }

    return data
      .map((row, index) => ({ index, row }))
      .sort((firstItem, secondItem) => {
      const firstValue = sortColumn.sortValue
        ? sortColumn.sortValue(firstItem.row, firstItem.index)
        : sortColumn.accessor
          ? (firstItem.row[sortColumn.accessor] as SortValue)
          : null;
      const secondValue = sortColumn.sortValue
        ? sortColumn.sortValue(secondItem.row, secondItem.index)
        : sortColumn.accessor
          ? (secondItem.row[sortColumn.accessor] as SortValue)
          : null;
      const comparison = compareSortValues(firstValue, secondValue);

      return sort.direction === "asc" ? comparison : -comparison;
      })
      .map((item) => item.row);
  }, [columns, data, sort]);

  const toggleSort = (columnId: string) => {
    setSort((currentSort) => {
      if (currentSort?.columnId !== columnId) {
        return { columnId, direction: "asc" };
      }

      if (currentSort.direction === "asc") {
        return { columnId, direction: "desc" };
      }

      return null;
    });
  };

  const renderSortIcon = (columnId: string) => {
    if (sort?.columnId !== columnId) {
      return <ArrowUpDown className="size-3.5" aria-hidden="true" />;
    }

    if (sort.direction === "asc") {
      return <ArrowUp className="size-3.5" aria-hidden="true" />;
    }

    return <ArrowDown className="size-3.5" aria-hidden="true" />;
  };

  return (
    <div className={cn("overflow-x-auto", className)}>
      <table
        className={cn(
          "w-full text-left text-sm",
          isBordered ? "" : "overflow-hidden rounded-xl",
          tableClassName,
        )}
        style={{ minWidth }}
      >
        <thead
          className={cn(
            "text-xs uppercase text-muted-foreground",
            isBordered ? "border-b bg-muted/40" : "border-y bg-background/70",
            headerClassName,
          )}
        >
          <tr>
            {columns.map((column) => (
              <th
                className={cn("px-4 py-3 font-medium", column.headerClassName)}
                key={column.id}
              >
                {column.sortable ? (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-left font-medium uppercase"
                    onClick={() => toggleSort(column.id)}
                  >
                    <span>{column.header}</span>
                    {renderSortIcon(column.id)}
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          className={cn(
            "divide-y",
            isBordered ? "" : "bg-background/40",
            bodyClassName,
          )}
        >
          {sortedData.length > 0 ? (
            sortedData.map((row, rowIndex) => (
              <tr
                className={cn(
                  "transition-colors",
                  isBordered ? "hover:bg-muted/40" : "hover:bg-background/70",
                  typeof rowClassName === "function"
                    ? rowClassName(row, rowIndex)
                    : rowClassName,
                )}
                key={getRowKey ? getRowKey(row, rowIndex) : rowIndex}
              >
                {columns.map((column) => (
                  <td
                    className={cn("px-4 py-4", column.className)}
                    key={column.id}
                  >
                    {column.cell
                      ? column.cell(row, rowIndex)
                      : column.accessor
                        ? formatCellValue(row[column.accessor])
                        : ""}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                className="px-4 py-8 text-center text-muted-foreground"
                colSpan={columns.length}
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;

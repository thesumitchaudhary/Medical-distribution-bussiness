import { PDFDocument, StandardFonts } from "pdf-lib";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import INVOICE_TEMPLATE from "../template/invoiceTemplate.ts";
import type {
  InvoiceTemplateData,
  InvoiceTemplateItem,
} from "../template/invoiceTemplate.ts";

export type GenerateInvoiceItem = {
  name: string;
  price: number;
  quantity: number;
  total?: number;
};

export type GenerateInvoiceInput = {
  invoiceNo: string;
  customerName: string;
  customerEmail?: string;
  customerAddress?: string[];
  orderDate: string;
  paymentStatus: string;
  items: GenerateInvoiceItem[];
  subtotal?: number;
  gst?: number;
  delivery?: number;
  grandTotal?: number;
};

export type GeneratedInvoice = {
  fileName: string;
  filePath: string;
  pdfBytes: Uint8Array;
  totals: {
    subtotal: number;
    gst: number;
    delivery: number;
    grandTotal: number;
  };
};

const invoicesDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../invoices",
);

const roundCurrency = (value: number): number => Number(value.toFixed(2));

const sanitizeFileName = (value: string): string =>
  value.replace(/[^a-zA-Z0-9_-]/g, "-");

export async function generateInvoice(
  input: GenerateInvoiceInput,
): Promise<GeneratedInvoice> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]);
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const items: InvoiceTemplateItem[] = input.items.map((item) => {
    const total = item.total ?? item.price * item.quantity;

    return {
      name: item.name,
      price: roundCurrency(item.price),
      quantity: item.quantity,
      total: roundCurrency(total),
    };
  });

  const subtotal =
    input.subtotal ?? items.reduce((sum, item) => sum + item.total, 0);
  const gst = input.gst ?? 0;
  const delivery = input.delivery ?? 0;
  const grandTotal = input.grandTotal ?? subtotal + gst + delivery;

  const invoiceData: InvoiceTemplateData = {
    invoiceNo: input.invoiceNo,
    customerName: input.customerName,
    ...(input.customerEmail ? { customerEmail: input.customerEmail } : {}),
    ...(input.customerAddress?.length
      ? { customerAddress: input.customerAddress }
      : {}),
    orderDate: input.orderDate,
    paymentStatus: input.paymentStatus,
    items,
    subtotal: roundCurrency(subtotal),
    gst: roundCurrency(gst),
    delivery: roundCurrency(delivery),
    grandTotal: roundCurrency(grandTotal),
  };

  INVOICE_TEMPLATE(
    page,
    {
      regular: regularFont,
      bold: boldFont,
    },
    invoiceData,
  );

  const pdfBytes = await pdfDoc.save();
  const fileName = `${sanitizeFileName(input.invoiceNo)}.pdf`;
  const filePath = path.join(invoicesDirectory, fileName);

  await fs.mkdir(invoicesDirectory, { recursive: true });
  await fs.writeFile(filePath, pdfBytes);

  return {
    fileName,
    filePath,
    pdfBytes,
    totals: {
      subtotal: invoiceData.subtotal,
      gst: invoiceData.gst,
      delivery: invoiceData.delivery,
      grandTotal: invoiceData.grandTotal,
    },
  };
}

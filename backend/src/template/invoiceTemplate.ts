import { rgb } from "pdf-lib";
import type { PDFFont, PDFPage } from "pdf-lib";

export type InvoiceTemplateItem = {
  name: string;
  price: number;
  quantity: number;
  total: number;
};

export type InvoiceTemplateData = {
  invoiceNo: string;
  customerName: string;
  customerEmail?: string;
  customerAddress?: string[];
  orderDate: string;
  paymentStatus: string;
  items: InvoiceTemplateItem[];
  subtotal: number;
  gst: number;
  delivery: number;
  grandTotal: number;
};

type InvoiceTemplateFonts = {
  regular: PDFFont;
  bold: PDFFont;
};

const formatCurrency = (amount: number): string => `Rs. ${amount.toFixed(2)}`;

const drawText = (
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  font: PDFFont,
  color = rgb(0.12, 0.12, 0.16),
): void => {
  page.drawText(text, { x, y, size, font, color });
};

const drawRightAlignedText = (
  page: PDFPage,
  text: string,
  rightX: number,
  y: number,
  size: number,
  font: PDFFont,
  color = rgb(0.12, 0.12, 0.16),
): void => {
  const width = font.widthOfTextAtSize(text, size);
  drawText(page, text, rightX - width, y, size, font, color);
};

const splitText = (
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] => {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;

    if (font.widthOfTextAtSize(nextLine, size) <= maxWidth) {
      currentLine = nextLine;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    currentLine = word;
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines.length > 0 ? lines : [text];
};

const drawWrappedText = (
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  font: PDFFont,
  maxWidth: number,
): number => {
  const lines = splitText(text, font, size, maxWidth);
  let nextY = y;

  for (const line of lines) {
    drawText(page, line, x, nextY, size, font, rgb(0.24, 0.25, 0.29));
    nextY -= size + 4;
  }

  return nextY;
};

const drawDivider = (page: PDFPage, y: number): void => {
  page.drawLine({
    start: { x: 48, y },
    end: { x: 547, y },
    thickness: 1,
    color: rgb(0.86, 0.88, 0.91),
  });
};

const drawSummaryRow = (
  page: PDFPage,
  label: string,
  amount: number,
  y: number,
  fonts: InvoiceTemplateFonts,
): void => {
  drawText(page, label, 356, y, 10, fonts.regular, rgb(0.3, 0.32, 0.36));
  drawRightAlignedText(page, formatCurrency(amount), 528, y, 10, fonts.bold);
};

export default function invoiceTemplate(
  page: PDFPage,
  fonts: InvoiceTemplateFonts,
  data: InvoiceTemplateData,
): void {
  const accent = rgb(0.09, 0.69, 0.67);
  const dark = rgb(0.13, 0.09, 0.24);
  const muted = rgb(0.42, 0.44, 0.49);

  page.drawRectangle({
    x: 0,
    y: 786,
    width: 595,
    height: 56,
    color: accent,
  });

  drawText(page, "MediCare", 48, 802, 22, fonts.bold, dark);
  drawRightAlignedText(page, "INVOICE", 547, 800, 28, fonts.bold, dark);

  drawText(page, "Bill To", 48, 742, 13, fonts.bold, dark);
  drawText(page, data.customerName, 48, 720, 12, fonts.bold);

  let customerY = 702;

  if (data.customerEmail) {
    drawText(page, data.customerEmail, 48, customerY, 10, fonts.regular, muted);
    customerY -= 16;
  }

  for (const addressLine of data.customerAddress ?? []) {
    customerY = drawWrappedText(
      page,
      addressLine,
      48,
      customerY,
      10,
      fonts.regular,
      220,
    );
  }

  drawText(page, "Invoice #", 356, 742, 10, fonts.bold, muted);
  drawRightAlignedText(page, data.invoiceNo, 528, 742, 10, fonts.regular);
  drawText(page, "Date", 356, 720, 10, fonts.bold, muted);
  drawRightAlignedText(page, data.orderDate, 528, 720, 10, fonts.regular);
  drawText(page, "Payment", 356, 698, 10, fonts.bold, muted);
  drawRightAlignedText(page, data.paymentStatus, 528, 698, 10, fonts.regular);

  drawDivider(page, 658);

  page.drawRectangle({
    x: 48,
    y: 622,
    width: 499,
    height: 28,
    color: rgb(0.83, 0.97, 0.96),
  });

  drawText(page, "Description", 60, 632, 10, fonts.bold, dark);
  drawRightAlignedText(page, "Price", 360, 632, 10, fonts.bold, dark);
  drawRightAlignedText(page, "Qty", 430, 632, 10, fonts.bold, dark);
  drawRightAlignedText(page, "Total", 528, 632, 10, fonts.bold, dark);

  let rowY = 596;

  for (const item of data.items.slice(0, 12)) {
    drawWrappedText(page, item.name, 60, rowY, 10, fonts.regular, 225);
    drawRightAlignedText(
      page,
      formatCurrency(item.price),
      360,
      rowY,
      10,
      fonts.regular,
    );
    drawRightAlignedText(
      page,
      String(item.quantity),
      430,
      rowY,
      10,
      fonts.regular,
    );
    drawRightAlignedText(
      page,
      formatCurrency(item.total),
      528,
      rowY,
      10,
      fonts.bold,
    );

    rowY -= 32;

    page.drawLine({
      start: { x: 48, y: rowY + 13 },
      end: { x: 547, y: rowY + 13 },
      thickness: 0.5,
      color: rgb(0.9, 0.91, 0.93),
    });
  }

  if (data.items.length > 12) {
    drawText(
      page,
      `+ ${data.items.length - 12} more items`,
      60,
      rowY,
      10,
      fonts.regular,
      muted,
    );
  }

  drawSummaryRow(page, "Subtotal", data.subtotal, 236, fonts);
  drawSummaryRow(page, "GST", data.gst, 214, fonts);
  drawSummaryRow(page, "Delivery", data.delivery, 192, fonts);

  page.drawRectangle({
    x: 340,
    y: 144,
    width: 207,
    height: 34,
    color: accent,
  });

  drawText(page, "Total", 356, 155, 13, fonts.bold, dark);
  drawRightAlignedText(
    page,
    formatCurrency(data.grandTotal),
    528,
    155,
    13,
    fonts.bold,
    dark,
  );

  drawDivider(page, 110);
  drawText(page, "Authorized Signature", 390, 72, 10, fonts.regular, muted);
}

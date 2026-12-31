// CU-10 RF-VE-05 RF-GE-07 RF-GE-09 RF-GE-10 CU-18
import type { PaperSales, ReadNotebook } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { discardReading, notebookPreview, readNotebookPage } from "./api";
import { readSale, type Paper, type PaperLine, type PaperSale } from "./createPaper";
import { parseAmount } from "./parseAmount";

const isEmpty = (sale: PaperSale): boolean => sale.lines.every(({ product }) => !product.trim());

// The product the server linked, or one of the ones it offered: picking it corrects nothing of what the AI read.
const linkedProduct = ({ page, productId }: PaperLine): string | null => {
  const linked = page ? [page.productId, ...page.options.map(({ id }) => id)] : [];
  return linked.includes(productId) ? "linked" : productId;
};

// What was read, to tell later whether the seller corrected it (ADR-0024).
const readText = (sales: PaperSale[]): string =>
  JSON.stringify(
    sales
      .filter(({ isRead }) => isRead)
      .map((sale) => ({
        ...{ ...sale, id: 0 },
        lines: sale.lines.map((line) => [linkedProduct(line), line.quantity, line.price]),
      })),
  );

// RF-VE-17: what the server remembers its product by; one typed by hand, nothing.
const notedOf = ({ page, isPicked }: PaperLine): PaperSales["sales"][number]["lines"][number]["noted"] =>
  page?.noted ? { text: page.noted, isPicked } : null;

// RF-GE-07: the reading is not kept when the sheet is left without saving (or read again).
export const discardPaperReading = (paper: Paper): void => {
  const reading = paper.reading.value;
  paper.reading.value = null;
  if (reading) void discardReading(reading.readingId).catch(() => undefined);
};

// The photo of the notebook page fills the sheet: the empty sales give way to the ones read, and the page's day
// becomes the sheet's. A reading that fails leaves «No se pudo leer la foto» and the sheet as it was (RF-GE-09);
// without a photo, «Reintentar» reads the last one again. With no AI chosen nothing is read: the sheet stays as it was,
// to type it with the photo in sight, which waits to be an example (RF-GE-10).
const unread = (paper: Paper, readingId: string | null): void => {
  if (readingId) paper.reading.value = { readingId, read: readText(paper.sales.value) };
  paper.photo.value = "unread";
};

const fill = (paper: Paper, customers: Customer[], page: ReadNotebook): void => {
  const invoiceOf = (id: string | null): "A" | "B" => customers.find((c) => c.id === id)?.invoiceType ?? "B";
  paper.sales.value = [
    ...paper.sales.value.filter((sale) => !isEmpty(sale)),
    ...page.lines.map((line) => readSale(line, invoiceOf(line.customerId))),
  ];
  const { readingId, ...read } = page;
  paper.page.value = read;
  if (read.day) paper.date.value = read.day;
  if (readingId) paper.reading.value = { readingId, read: readText(paper.sales.value) };
  paper.photo.value = "read";
};

export const readPhoto = async (paper: Paper, customers: Customer[], photo?: Blob): Promise<void> => {
  const file = photo ?? (paper.file.value as Blob);
  paper.file.value = file;
  paper.page.value = notebookPreview();
  paper.photo.value = "reading";
  const page = await readNotebookPage(file).catch(() => null);
  if (!page) {
    paper.photo.value = "failed";
    return;
  }
  discardPaperReading(paper);
  if (aiSpend.value === "notChosen") unread(paper, page.readingId);
  else fill(paper, customers, page);
};

// RF-VE-05: the sales with a product, as the server takes them (paperCheck already said nothing is missing).
export const paperToSave = (paper: Paper): PaperSales => {
  const reading = paper.reading.value;
  return {
    day: paper.date.value,
    sales: paper.sales.value
      .filter((sale) => !isEmpty(sale))
      .map(({ lines, paymentMethod, invoiceType, customerId }) => ({
        lines: lines
          .filter(({ product }) => product.trim())
          .map((line) => ({
            productId: line.productId as string,
            quantity: parseAmount(line.quantity),
            price: parseAmount(line.price),
            noted: notedOf(line),
          })),
        ...{ paymentMethod, invoiceType, customerId },
      })),
    reading: reading && {
      readingId: reading.readingId,
      isCorrected: readText(paper.sales.value) !== reading.read,
    },
  };
};

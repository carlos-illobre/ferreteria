// CU-10 RF-VE-05 RF-GE-07 RF-GE-09 RF-GE-10 CU-18, ADR-0034 §9
import type { ReadingStage } from "@shared/reading/types";
import type { NotebookLine, PaperSales, ReadNotebook } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { discardReading, readNotebookPage } from "./api";
import { paperSale, type Paper, type PaperLine, type PaperSale } from "./createPaper";
import { pageOnSheet, type PageOnSheet } from "./paperSeen";
import { paperStage } from "./paperStage";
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

// Nothing at all written on it.
const isBlank = (sale: PaperSale): boolean =>
  !sale.customerId &&
  sale.lines.every(({ product, quantity, price }) => !`${product}${quantity}${price}`.trim());

// Without sales, one empty stays to fill in.
const keepOne = (paper: Paper): void => {
  if (paper.sales.value.length === 0) paper.sales.value = [paperSale()];
};

// The blank ones go before anything is read, not once there is something under them.
const start = (paper: Paper, photo: Blob | undefined): number => {
  if (photo) {
    paper.file.value = photo;
    // The page read before is of the sheet now.
    paper.seen.value = [];
  }
  paper.sales.value = paper.sales.value.filter((sale) => !isBlank(sale));
  paper.stage.value = { kind: "sending", percent: 0 };
  paper.photo.value = "reading";
  paper.turn.value += 1;
  return paper.turn.value;
};

const stop = (paper: Paper): void => {
  const isSome = paper.sales.value.some(({ id }) => paper.seen.value.some((seen) => seen.id === id));
  keepOne(paper);
  paper.photo.value = isSome ? "cut" : "failed";
};

const readingOf = (paper: Paper, readingId: string | null): void => {
  if (readingId) paper.reading.value = { readingId, read: readText(paper.sales.value) };
};

// Closed: what is still being read is not for this sheet (RF-GE-07).
export const leavePaper = (paper: Paper): void => void (paper.turn.value += 1);

const drop = (page: ReadNotebook | null): void => {
  if (page?.readingId) void discardReading(page.readingId).catch(() => undefined);
};

const finish = (paper: Paper, { readingId, ...page }: ReadNotebook, onSheet: PageOnSheet): void => {
  discardPaperReading(paper);
  const isRead = aiSpend.value !== "notChosen";
  if (isRead) {
    onSheet.settle(page.lines);
    paper.page.value = page;
  }
  keepOne(paper);
  readingOf(paper, readingId);
  paper.photo.value = isRead ? "read" : "unread";
};

// The photo of the notebook page fills the sheet: its sales go under the ones there, each once it is read, and the page's day
// becomes the sheet's, unless the person changed it meanwhile. A reading that fails leaves «No se pudo leer la foto» and the
// sheet as it was, or what was already read, to go on by hand (RF-GE-09);
// without a photo, «Reintentar» reads the last one again. With no AI chosen nothing is read: the sheet stays as it was,
// to type it with the photo in sight, which waits to be an example (RF-GE-10).
export const readPhoto = async (paper: Paper, customers: Customer[], photo?: Blob): Promise<void> => {
  const turn = start(paper, photo);
  const day = paper.date.value;
  const onSheet = pageOnSheet(paper, customers);
  const onStage = (stage: ReadingStage<NotebookLine>): void => {
    if (paper.turn.value !== turn) return;
    if (stage.stage === "element") onSheet.add(stage.element);
    paper.stage.value = paperStage(stage);
  };
  const page = await readNotebookPage(paper.file.value as Blob, onStage).catch(() => null);
  if (paper.turn.value !== turn) return drop(page);
  if (!page) return stop(paper);
  if (page.day && paper.date.value === day) paper.date.value = page.day;
  finish(paper, page, onSheet);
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

// CU-10 RF-VE-05 RF-GE-07 RF-GE-09 RF-GE-10 CU-18, ADR-0034 §9
import type { NotebookLine, ReadNotebook } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { readLive } from "@domain/LiveReading/livePhoto";
import type { PaperOnSheet } from "@domain/LiveReading/paperOnSheet";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { discardReading, readNotebookPage } from "./api";
import { paperSale, type Paper, type PaperSale } from "./createPaper";
import { paperReadText } from "./paperReadText";
import { pageOnSheet, seenSales } from "./paperSeen";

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
const start = (paper: Paper, photo: Blob | undefined): void => {
  if (photo) {
    paper.file.value = photo;
    // The page read before is of the sheet now; while it is said to be cut, this may be another photo of the same one (matchUp).
    if (paper.photo.value !== "cut") paper.seen.value = [];
  }
  paper.sales.value = paper.sales.value.filter((sale) => !isBlank(sale));
  paper.photo.value = "reading";
};

// Closed: what is still being read is not for this sheet (RF-GE-07).
export const leavePaper = (paper: Paper): void => {
  paper.turn.value += 1;
  paper.file.value = null;
};

// «Dejar lo leído»: as if the page were only what was read of it; the next photo is of another one.
export const keepRead = (paper: Paper): void => {
  const lines = seenSales(paper).map(({ line }) => line);
  paper.page.value = { head: "", day: null, lines };
  paper.photo.value = lines.length ? "read" : "none";
};

const takeReading = (paper: Paper, readingId: string | null): void => {
  if (paper.reading.value?.readingId !== readingId) discardPaperReading(paper);
  if (readingId) paper.reading.value = { readingId, read: paperReadText(paper.sales.value) };
};

// It came once nobody waited for it. Of this sheet's photo it is kept, for «Reintentar» gets this same one, and goes with the
// sheet, saved or closed; of a sheet closed or of a photo taken again, it is discarded.
const comeLate = (paper: Paper, file: Blob, page: ReadNotebook): void => {
  if (!page.readingId) return;
  if (paper.file.value !== file) return void discardReading(page.readingId).catch(() => undefined);
  if (paper.photo.value !== "reading") takeReading(paper, page.readingId);
};

const finish = (
  paper: Paper,
  { readingId, ...page }: ReadNotebook,
  onSheet: PaperOnSheet<NotebookLine>,
): void => {
  const isRead = aiSpend.value !== "notChosen";
  if (isRead) {
    onSheet.settle(page.lines);
    paper.page.value = page;
  }
  keepOne(paper);
  takeReading(paper, readingId);
  paper.photo.value = isRead ? "read" : "unread";
};

// The photo of the notebook page fills the sheet: its sales go under the ones there, each once it is read, and the page's day
// becomes the sheet's, unless the person changed it meanwhile. A reading that fails leaves «No se pudo leer la foto» and the
// sheet as it was, or what was already read, to go on by hand (RF-GE-09); so does «Dejar de leer»;
// without a photo, «Reintentar» reads the last one again. With no AI chosen nothing is read: the sheet stays as it was,
// to type it with the photo in sight, which waits to be an example (RF-GE-10).
export const readPhoto = (paper: Paper, customers: Customer[], photo?: Blob): Promise<void> => {
  start(paper, photo);
  const file = paper.file.value as Blob;
  const day = paper.date.value;
  const onSheet = pageOnSheet(paper, customers);
  return readLive(paper, {
    file,
    read: readNotebookPage,
    onLine: onSheet.add,
    onDone: (page) => {
      if (page.day && paper.date.value === day) paper.date.value = page.day;
      finish(paper, page, onSheet);
    },
    onCut: (isStopped) => {
      onSheet.cut();
      const isSome = isStopped || seenSales(paper).length > 0;
      keepOne(paper);
      paper.photo.value = isSome ? "cut" : "failed";
    },
    onLate: (page) => comeLate(paper, file, page),
  });
};

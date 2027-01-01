// CU-10 RF-VE-05 RF-GE-07 RF-GE-09 RF-GE-10 CU-18, ADR-0034 §9
import type { ReadingStage } from "@shared/reading/types";
import type { NotebookLine, ReadNotebook } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { discardReading, readNotebookPage } from "./api";
import { paperSale, type PageAsked, type Paper, type PaperSale } from "./createPaper";
import { paperReadText } from "./paperReadText";
import { pageOnSheet, seenOnSheet, type PageOnSheet } from "./paperSeen";
import { paperStage } from "./paperStage";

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
    // The page read before is of the sheet now; while it is said to be cut, this may be another photo of the same one (paperSeen).
    if (paper.photo.value !== "cut") paper.seen.value = [];
  }
  paper.sales.value = paper.sales.value.filter((sale) => !isBlank(sale));
  paper.stage.value = { kind: "sending", percent: 0 };
  paper.photo.value = "reading";
  paper.turn.value += 1;
  return paper.turn.value;
};

// Closed: what is still being read is not for this sheet (RF-GE-07).
export const leavePaper = (paper: Paper): void => {
  paper.turn.value += 1;
  paper.file.value = null;
};

// «Dejar lo leído»: as if the page were only what was read of it; the next photo is of another one.
export const keepRead = (paper: Paper): void => {
  const lines = seenOnSheet(paper).map(({ line }) => line);
  paper.page.value = { head: "", day: null, lines };
  paper.photo.value = lines.length ? "read" : "none";
};

const takeReading = (paper: Paper, readingId: string | null): void => {
  if (paper.reading.value?.readingId !== readingId) discardPaperReading(paper);
  if (readingId) paper.reading.value = { readingId, read: paperReadText(paper.sales.value) };
};

// It came once nobody waited for it. Of this sheet's photo it is kept, for «Reintentar» gets this same one, and goes with the
// sheet, saved or closed; of a sheet closed or of a photo taken again, it is discarded.
const comeLate = (paper: Paper, file: Blob, page: ReadNotebook | null): void => {
  if (!page?.readingId) return;
  if (paper.file.value !== file) return void discardReading(page.readingId).catch(() => undefined);
  if (paper.photo.value !== "reading") takeReading(paper, page.readingId);
};

const finish = (paper: Paper, { readingId, ...page }: ReadNotebook, onSheet: PageOnSheet): void => {
  const isRead = aiSpend.value !== "notChosen";
  if (isRead) {
    onSheet.settle(page.lines);
    paper.page.value = page;
  }
  keepOne(paper);
  takeReading(paper, readingId);
  paper.photo.value = isRead ? "read" : "unread";
};

// The photo, asked once: read again while it still is («Dejar de leer» and then «Reintentar»), what it told so far comes at once
// and the rest as it is told.
const ask = (paper: Paper, file: Blob, hear: PageAsked["hear"]): Promise<ReadNotebook | null> => {
  const going = paper.asked.value;
  if (going?.file === file) {
    going.told.forEach(hear);
    going.hear = hear;
    return going.page;
  }
  const asked: PageAsked = { file, told: [], hear, page: Promise.resolve(null) };
  paper.asked.value = asked;
  const onStage = (stage: ReadingStage<NotebookLine>): void => {
    asked.told.push(stage);
    asked.hear(stage);
  };
  asked.page = readNotebookPage(file, onStage)
    .catch(() => null)
    .finally(() => {
      if (paper.asked.value === asked) paper.asked.value = null;
    });
  return asked.page;
};

// The photo of the notebook page fills the sheet: its sales go under the ones there, each once it is read, and the page's day
// becomes the sheet's, unless the person changed it meanwhile. A reading that fails leaves «No se pudo leer la foto» and the
// sheet as it was, or what was already read, to go on by hand (RF-GE-09); so does «Dejar de leer»;
// without a photo, «Reintentar» reads the last one again. With no AI chosen nothing is read: the sheet stays as it was,
// to type it with the photo in sight, which waits to be an example (RF-GE-10).
export const readPhoto = async (paper: Paper, customers: Customer[], photo?: Blob): Promise<void> => {
  const turn = start(paper, photo);
  const file = paper.file.value as Blob;
  const day = paper.date.value;
  const onSheet = pageOnSheet(paper, customers, !photo);
  const cut = (isStopped: boolean): void => {
    onSheet.cut();
    const isSome = isStopped || seenOnSheet(paper).length > 0;
    keepOne(paper);
    paper.photo.value = isSome ? "cut" : "failed";
  };
  paper.stopReading.value = () => {
    paper.turn.value += 1;
    cut(true);
  };
  const page = await ask(paper, file, (stage) => {
    if (paper.turn.value !== turn) return;
    if (stage.stage === "element") onSheet.add(stage.element);
    paper.stage.value = paperStage(stage);
  });
  if (paper.turn.value !== turn) return comeLate(paper, file, page);
  if (!page) return cut(false);
  if (page.day && paper.date.value === day) paper.date.value = page.day;
  finish(paper, page, onSheet);
};

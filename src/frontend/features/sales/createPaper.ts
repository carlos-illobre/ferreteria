// CU-10 RF-VE-05 RF-VE-16 RF-VE-17
import { signal, type Signal } from "@preact/signals";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { livePhoto, type LivePhoto } from "@domain/LiveReading/livePhoto";
import type { SeenLine } from "@domain/LiveReading/readLines";
import type { NotebookLine, NotebookMatch, NotebookPage, ReadNotebook } from "@shared/sales/types";
import type { InvoiceType, PaymentMethodId, SaleUnit } from "@shared/sell/types";

export interface PaperLine {
  id: number;
  // The product picked from the catalog (or linked by the reading); null while only typed.
  productId: string | null;
  product: string;
  quantity: string;
  price: string;
  // What they are in, as the line shows it (RF-VE-18): the product may be sold by another unit when it is saved.
  unit: SaleUnit | null;
  content: number | null;
  // Read from the photo without a price: the field says so.
  isUnread: boolean;
  // RF-VE-16, RF-VE-17: how the page said it, and what it was linked to; null: typed by hand.
  page: NotebookLine | null;
  // How its product was chosen, while no person did; and whether one picked or confirmed it.
  match: NotebookMatch | null;
  isPicked: boolean;
}

export interface PaperSale {
  id: number;
  lines: PaperLine[];
  paymentMethod: PaymentMethodId;
  customerId: string | null;
  invoiceType: InvoiceType;
  // Read from the photo: marked to be checked.
  isRead: boolean;
  // Of a page read again, and maybe one already on the sheet, or taken out of it (RF-GE-09).
  mayRepeat: boolean;
}

// RF-GE-07: the reading the sheet came from, and the sales as they were read (to say if they were corrected).
export interface PaperReading {
  readingId: string;
  read: string;
}

// A sale put on the sheet while its page is read, and the line it came from.
export type SeenSale = SeenLine<NotebookLine>;

// Its stage and its sales already read: while it is, they cannot be changed (ADR-0034 §9). Stopped, what was read stays, as a cut.
export interface Paper extends LivePhoto<NotebookLine, ReadNotebook> {
  date: Signal<string>;
  sales: Signal<PaperSale[]>;
  // failed: the reading broke or did not answer (RF-GE-09); cut: it broke with some sales already on the sheet, or the person
  // stopped it: another photo is of the same page; unread: no AI is
  // chosen, so the photo stays in sight to type the sales from it (RF-GE-10).
  photo: Signal<"none" | "reading" | "read" | "failed" | "cut" | "unread">;
  // The sales of the last page read.
  seen: Signal<SeenSale[]>;
  // The notebook page, once photographed; and the photo itself, for «Reintentar».
  page: Signal<NotebookPage | null>;
  file: Signal<Blob | null>;
  reading: Signal<PaperReading | null>;
  // RF-TE-07: of the products like a line, the one Enter picks while the cursor is in its box.
  marked: Signal<{ lineId: number; at: number } | null>;
}

let nextId = 1;

export const paperLine = (line: Partial<PaperLine> = {}): PaperLine => ({
  ...{ id: nextId++, productId: null, product: "", quantity: "", price: "", isUnread: false },
  ...{ page: null, match: null, isPicked: false, unit: null, content: null },
  ...line,
});

export const paperSale = (sale: Partial<PaperSale> = {}): PaperSale => ({
  ...{ id: nextId++, lines: [paperLine()], paymentMethod: "cash", customerId: null },
  ...{ invoiceType: "B", isRead: false, mayRepeat: false },
  ...sale,
});

// «1.234,50», to the cent as it was noted; empty and marked if it was not read or is no price.
const notedPrice = (price: number | null): string => {
  if (price === null || price <= 0) return "";
  const [pesos, cents] = price.toFixed(2).split(".");
  return formatThousands(Number(pesos)) + (cents === "00" ? "" : `,${cents}`);
};

// A sale as the notebook page wrote it.
export const readSale = (line: NotebookLine, invoiceType: InvoiceType): PaperSale =>
  paperSale({
    lines: [
      paperLine({
        ...{ productId: line.productId, product: line.product, quantity: line.quantity },
        ...{ price: notedPrice(line.price), isUnread: !notedPrice(line.price) },
        ...{ page: line, match: line.match, unit: line.unit ?? null, content: line.content ?? null },
      }),
    ],
    ...{ paymentMethod: line.paymentMethod, customerId: line.customerId, invoiceType, isRead: true },
  });

// The paper sales of one day, one empty to start.
export const createPaper = (date: string): Paper => ({
  date: signal(date),
  sales: signal([paperSale()]),
  photo: signal("none"),
  ...livePhoto(),
  seen: signal([]),
  page: signal(null),
  file: signal(null),
  reading: signal(null),
  marked: signal(null),
});

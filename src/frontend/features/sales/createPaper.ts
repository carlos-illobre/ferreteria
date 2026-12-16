// CU-10 RF-VE-05
import { signal, type Signal } from "@preact/signals";
import { formatThousands } from "@lib/format/formatThousands";
import type { InvoiceType, PaymentMethodId } from "@shared/sell/types";
import type { NotebookLine, NotebookPage } from "./mocks/notebookPage";

export interface PaperLine {
  id: number;
  product: string;
  quantity: string;
  price: string;
  // Read from the photo without a price: the field says so.
  isUnread: boolean;
}

export interface PaperSale {
  id: number;
  lines: PaperLine[];
  paymentMethod: PaymentMethodId;
  customerId: string | null;
  invoiceType: InvoiceType;
  // Read from the photo: marked to be checked.
  isRead: boolean;
}

export interface Paper {
  date: Signal<string>;
  sales: Signal<PaperSale[]>;
  // failed: the reading broke or did not answer (RF-GE-09).
  photo: Signal<"none" | "reading" | "read" | "failed">;
  // The photo of the notebook page, once taken.
  page: Signal<NotebookPage | null>;
}

let nextId = 1;

export const paperLine = (line: Partial<PaperLine> = {}): PaperLine => ({
  ...{ id: nextId++, product: "", quantity: "", price: "", isUnread: false },
  ...line,
});

export const paperSale = (sale: Partial<PaperSale> = {}): PaperSale => ({
  ...{ id: nextId++, lines: [paperLine()], paymentMethod: "cash", customerId: null },
  ...{ invoiceType: "B", isRead: false },
  ...sale,
});

// A sale as the notebook page wrote it.
export const readSale = (line: NotebookLine, invoiceType: InvoiceType): PaperSale =>
  paperSale({
    lines: [
      paperLine({
        ...{ product: line.product, quantity: line.quantity },
        ...{ price: line.price ? formatThousands(line.price) : "", isUnread: line.price === null },
      }),
    ],
    ...{ paymentMethod: line.paymentMethod, customerId: line.customerId, invoiceType, isRead: true },
  });

// The paper sales of one day, one empty to start.
export const createPaper = (date: string): Paper => ({
  date: signal(date),
  sales: signal([paperSale()]),
  photo: signal("none"),
  page: signal(null),
});

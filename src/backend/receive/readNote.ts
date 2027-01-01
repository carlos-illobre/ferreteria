// POST /api/receive/read (CU-13 steps 1–2, CU-18, RF-CO-02, RF-CO-07, ADR-0034 §4): the photo of a delivery note
// read, and what it says linked to the supplier of the list, its products and its open order. Nothing enters the
// stock here: only once the user confirms. Each line goes as it is read, linked the same way, with the supplier read before it, to
// whoever sees it live (ADR-0034 §9). Not read (no provider chosen, RF-GE-10): without a document.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { likenessOf } from "@backend/app/likenessOf";
import { shopClock } from "@backend/app/shopClock";
import { readPhoto } from "@backend/reading/readPhoto";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { DeliveryNoteReading } from "@shared/receive/deliveryNoteReadingSchema";
import type { PhotoReading } from "@shared/reading/types";
import type { DeliveryNote, SeenNoteLine } from "@shared/receive/types";
import { linkedLine, linkedLines, type LinkFacts } from "./linkedLines";
import { openOrderOf } from "./openOrders";
import { awaitedLines } from "./orderLines";
import { supplierNamed, type NamedSupplier } from "@backend/app/supplierNamed";
import { supplierProducts } from "./supplierProducts";

const linkFacts = async (c: Context<AppEnv>, supplier: NamedSupplier | null): Promise<LinkFacts> => {
  if (!supplier) return { products: [], index: await likenessOf([]), ordered: new Set(), awaited: null };
  const { db } = c.var;
  const order = await openOrderOf(db, supplier.id);
  const awaited = order && (await awaitedLines(db, order));
  const products = await supplierProducts(db, supplier.id);
  const ordered = new Set(awaited?.map(({ productId }) => productId));
  return { products, index: await likenessOf(products), ordered, awaited };
};

// RF-CO-04: handed to Facturas only when the photo shows all it needs to be paid.
const invoiceOf = ({ invoice }: DeliveryNoteReading): DeliveryNote["invoice"] => {
  if (!invoice?.number || !invoice.total || !invoice.dueDate) return null;
  return { number: invoice.number, total: invoice.total, dueDate: invoice.dueDate };
};

type Head = Partial<Pick<DeliveryNoteReading, "supplier" | "number" | "date">>;

interface NoteSupplier {
  name: string;
  facts: LinkFacts;
}

// Looked for once: the same for each line and for the whole note.
const supplierOnce = (c: Context<AppEnv>): ((read: string | null) => Promise<NoteSupplier>) => {
  const found = new Map<string | null, Promise<NoteSupplier>>();
  const look = async (read: string | null): Promise<NoteSupplier> => {
    const supplier = await supplierNamed(c.var.db, read);
    return { name: supplier?.name ?? "", facts: await linkFacts(c, supplier) };
  };
  return (read) => {
    const looked = found.get(read) ?? look(read);
    found.set(read, looked);
    return looked;
  };
};

const headOf = (c: Context<AppEnv>, { number, date }: Head, supplier: NoteSupplier) => {
  const now = c.var.clock();
  const today = businessDay(now);
  return {
    supplier: supplier.name,
    number: number ?? "",
    date: date ?? today,
    takenAt: `${dayMonth(today)}, ${shopClock(now)}`,
  };
};

export const readNote = async (c: Context<AppEnv>): Promise<PhotoReading<DeliveryNote>> => {
  const supplierOf = supplierOnce(c);
  const { readingId, document, spend } = await readPhoto(c, "deliveryNote", {
    shown: async (line, head): Promise<SeenNoteLine> => {
      const supplier = await supplierOf(head.supplier ?? null);
      return { ...headOf(c, head, supplier), line: linkedLine(line, supplier.facts) };
    },
  });
  if (!document) return { readingId, document, spend };
  const supplier = await supplierOf(document.supplier);
  const lines = linkedLines(document.lines, supplier.facts);
  const note = { ...headOf(c, document, supplier), lines, invoice: invoiceOf(document) };
  return { readingId, document: note, spend };
};

// POST /api/receive/read (CU-13 steps 1–2, CU-18, RF-CO-02, RF-CO-07, ADR-0034 §4): the photo of a delivery note
// read, and what it says linked to the supplier of the list, its products and its open order. Nothing enters the
// stock here: only once the user confirms. Not read (no provider chosen, RF-GE-10): without a document.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { shopClock } from "@backend/app/shopClock";
import { readPhoto } from "@backend/reading/readPhoto";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { DeliveryNoteReading } from "@shared/receive/deliveryNoteReadingSchema";
import type { PhotoReading } from "@shared/reading/types";
import type { DeliveryNote } from "@shared/receive/types";
import { linkedLines, type LinkFacts } from "./linkedLines";
import { openOrderOf } from "./openOrders";
import { awaitedLines } from "./orderLines";
import { supplierNamed, type NamedSupplier } from "@backend/app/supplierNamed";
import { supplierProducts } from "./supplierProducts";

const linkFacts = async (c: Context<AppEnv>, supplier: NamedSupplier | null): Promise<LinkFacts> => {
  if (!supplier) return { products: [], awaited: null };
  const { db } = c.var;
  const order = await openOrderOf(db, supplier.id);
  return {
    products: await supplierProducts(db, supplier.id),
    awaited: order && (await awaitedLines(db, order)),
  };
};

// RF-CO-04: handed to Facturas only when the photo shows all it needs to be paid.
const invoiceOf = ({ invoice }: DeliveryNoteReading): DeliveryNote["invoice"] => {
  if (!invoice?.number || !invoice.total || !invoice.dueDate) return null;
  return { number: invoice.number, total: invoice.total, dueDate: invoice.dueDate };
};

const noteOf = async (c: Context<AppEnv>, document: DeliveryNoteReading): Promise<DeliveryNote> => {
  const supplier = await supplierNamed(c.var.db, document.supplier);
  const now = c.var.clock();
  const today = businessDay(now);
  return {
    supplier: supplier?.name ?? "",
    number: document.number ?? "",
    date: document.date ?? today,
    takenAt: `${dayMonth(today)}, ${shopClock(now)}`,
    lines: linkedLines(document.lines, await linkFacts(c, supplier)),
    invoice: invoiceOf(document),
  };
};

export const readNote = async (c: Context<AppEnv>): Promise<PhotoReading<DeliveryNote>> => {
  const { readingId, document, spend } = await readPhoto(c, "deliveryNote");
  return { readingId, document: document && (await noteOf(c, document)), spend };
};

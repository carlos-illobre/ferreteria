// CU-18 RF-CO-04, ADR-0034: the photo of a supplier invoice, read. The supplier read is given as the one of the
// list it names (without case nor accents, one name inside the other); null when it names none, so the user
// picks it.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { readPhoto } from "@backend/reading/readPhoto";
import { foldSearchText } from "@shared/catalog/foldSearchText";
import type { InvoiceReading } from "@shared/invoices/invoiceReadingSchema";
import type { PhotoReading } from "@shared/reading/types";

const isNamed = (read: string, name: string): boolean => {
  const [one, other] = [foldSearchText(read.trim()), foldSearchText(name)];
  return one.includes(other) || other.includes(one);
};

export const readInvoice = async (c: Context<AppEnv>): Promise<PhotoReading<InvoiceReading>> => {
  const reading = await readPhoto(c, "invoice");
  const read = reading.document.supplier;
  if (!read?.trim()) return { ...reading, document: { ...reading.document, supplier: null } };
  const suppliers = await c.var.db.selectFrom("supplier").select("name").orderBy("name").execute();
  const known = suppliers.find(({ name }) => isNamed(read, name));
  return { ...reading, document: { ...reading.document, supplier: known?.name ?? null } };
};

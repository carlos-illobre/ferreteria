// RF-CO-04 RF-GE-07: an invoice photographed (or typed) in Facturas, to be paid by its due day or already paid;
// the reading it came from is ended, so its photo is deleted (ADR-0026 §2), or, typed by hand from its photo while no
// AI is chosen, kept as an example with what was saved (RF-GE-10).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { confirmReading } from "@backend/reading/confirmReading";
import type { AddInvoice, SupplierInvoice } from "@shared/invoices/types";
import { supplierIdOf } from "./supplierIdOf";
import { toCents } from "@shared/units/toCents";

export const addInvoice = async (c: Context<AppEnv>, invoice: AddInvoice): Promise<SupplierInvoice> => {
  const { db } = c.var;
  const now = c.var.clock();
  const id = newId(now);
  await db
    .insertInto("supplier_invoice")
    .values({
      ...{ id, supplier_id: await supplierIdOf(db, invoice.supplier), number: invoice.number },
      ...{
        total_cents: toCents(invoice.total),
        due_day: invoice.dueDate,
        paid_day: invoice.paidDate,
      },
      ...{ receiving_id: null, created_at: now.toISOString(), day: businessDay(now) },
    })
    .execute();
  const { supplier, number, total, dueDate, paidDate } = invoice;
  await confirmReading(c, invoice.reading, () => ({
    kind: "invoice",
    answer: { supplier, number, total, dueDate },
  }));
  return { id, supplier, number, total, dueDate, paidDate, deliveryNote: null, receivedDate: null };
};

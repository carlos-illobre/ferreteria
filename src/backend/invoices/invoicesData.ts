// The screen Facturas (CU-15, RF-CO-04): every supplier invoice, the unpaid ones first by due day and then the
// paid ones, newest payment first; the ones that came with the goods say their delivery note (CU-13).
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { StartContext } from "@backend/app/featureModules";
import type { Database } from "@backend/db/schema";
import { monthSpend } from "@backend/reading/monthSpend";
import type { InvoicesData, SupplierInvoice } from "@shared/invoices/types";

// Unpaid first, the one due soonest on top; then the paid ones, the latest payment on top.
const byDue = (one: SupplierInvoice, other: SupplierInvoice): number => {
  if (one.paidDate === null || other.paidDate === null)
    return (
      Number(one.paidDate !== null) - Number(other.paidDate !== null) ||
      one.dueDate.localeCompare(other.dueDate)
    );
  return other.paidDate.localeCompare(one.paidDate);
};

const invoicesOf = async (db: Kysely<Database>): Promise<SupplierInvoice[]> => {
  const rows = await db
    .selectFrom("supplier_invoice")
    .innerJoin("supplier", "supplier.id", "supplier_invoice.supplier_id")
    .leftJoin("receiving", "receiving.id", "supplier_invoice.receiving_id")
    .select(["supplier_invoice.id", "supplier.name", "supplier_invoice.number", "total_cents"])
    .select(["due_day", "paid_day", "receiving.number as note", "receiving.day as received_day"])
    .orderBy("supplier_invoice.created_at", "desc")
    .execute();
  const invoices = rows.map((row) => ({
    id: row.id,
    supplier: row.name,
    number: row.number,
    total: row.total_cents / 100,
    dueDate: row.due_day,
    paidDate: row.paid_day,
    deliveryNote: row.note,
    receivedDate: row.received_day,
  }));
  return invoices.sort(byDue);
};

export const invoicesData = async (run: StartContext): Promise<InvoicesData> => {
  const { db, clock } = run;
  const suppliers = await db.selectFrom("supplier").select("name").orderBy("name").execute();
  return {
    invoices: await invoicesOf(db),
    suppliers: suppliers.map(({ name }) => name),
    today: businessDay(clock()),
    spend: await monthSpend(run),
  };
};

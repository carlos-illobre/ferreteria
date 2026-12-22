// RF-CO-04: an invoice paid outside the app, recorded as paid today. A change of state (ADR-0022 §5): only an
// unpaid one moves; one already paid answers 409 and an unknown one 404.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import type { MarkPaid } from "@shared/invoices/types";

export const markPaid = async (
  c: Context<AppEnv>,
  { invoiceId }: MarkPaid,
): Promise<{ invoiceId: string; paidDate: string }> => {
  const paidDate = businessDay(c.var.clock());
  const { numUpdatedRows } = await c.var.db
    .updateTable("supplier_invoice")
    .set({ paid_day: paidDate })
    .where("id", "=", invoiceId)
    .where("paid_day", "is", null)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows > 0n) return { invoiceId, paidDate };
  const invoice = await c.var.db
    .selectFrom("supplier_invoice")
    .select("id")
    .where("id", "=", invoiceId)
    .executeTakeFirst();
  if (!invoice) throw new ApiError(404, "invoice_not_found", "The invoice does not exist.");
  throw new ApiError(409, "invoice_already_paid", "The invoice was already paid.");
};

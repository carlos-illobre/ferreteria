// RF-RS-34 RF-RS-35 ADR-0061 §5: a receipt's PDF: the one kept when it was issued or voided; before, one drawn now that says it is worth
// nothing.
import type { Kysely } from "kysely";
import { totalsOf } from "../shared/totalsOf";
import type { StoredReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import { pdfOf, sheetFor } from "./printReceipt";
import type { PayslipTables } from "./tables";
import { workReceipt } from "./workReceipt";

const draftPdf = async (db: Kysely<PayslipTables>, receipt: StoredReceipt, now: string): Promise<Buffer> => {
  const { lines, ...worked } = await workReceipt(db, receipt);
  if (!lines) throw payslipRefusals.pending(worked.missing);
  if (totalsOf(lines).net < 0) throw payslipRefusals.belowZero();
  const { sheet, logo } = await sheetFor(db, receipt, { ...worked, lines, issued: null });
  return pdfOf(sheet, logo, { copies: ["Sin valor"], stamp: "Borrador, sin valor", now });
};

export const readReceiptPdf = async (
  db: Kysely<PayslipTables>,
  id: string,
  { now }: { now: string },
): Promise<Buffer> => {
  const receipt = await db.selectFrom("payslip_receipt").selectAll().where("id", "=", id).executeTakeFirst();
  if (!receipt) throw payslipRefusals.notFound();
  const kept = receipt.voided_pdf ?? receipt.pdf;
  return kept === null ? draftPdf(db, receipt, now) : Buffer.from(kept, "base64");
};

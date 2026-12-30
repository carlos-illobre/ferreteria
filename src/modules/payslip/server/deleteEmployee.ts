// RF-RS-51: somebody without issued receipts can be taken away, with their drafts, their phones and what was filled in of them; with any, even a voided one,
// they stay.
import type { AskedReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";

export const deleteEmployee = async ({ db }: PayslipWrite, { id, seen }: AskedReceipt): Promise<void> => {
  const stored = await db
    .selectFrom("payslip_employee")
    .select("version")
    .where("id", "=", id)
    .executeTakeFirst();
  if (!stored) throw payslipRefusals.notFound();
  if (stored.version !== seen) throw payslipRefusals.changed();
  const receipts = db.selectFrom("payslip_receipt").select("id").where("employee_id", "=", id);
  if (await receipts.where("number", "is not", null).executeTakeFirst()) throw payslipRefusals.hasReceipts();
  await db.deleteFrom("payslip_receipt").where("employee_id", "=", id).execute();
  await db.deleteFrom("payslip_setting").where("owner_id", "=", id).execute();
  await db.deleteFrom("payslip_phone").where("employee_id", "=", id).execute();
  await db.deleteFrom("payslip_employee").where("id", "=", id).execute();
};

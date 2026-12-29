// ADR-0061 §4: writes over the version someone opened, and answers the new one. Two people at once: only the first one writes.
import type { OpenedReceipt, StoredReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";

export const writeReceipt = async (
  { db, now, userId }: PayslipWrite,
  { receipt, status }: OpenedReceipt,
  changes: Partial<StoredReceipt> = {},
): Promise<number> => {
  const version = receipt.version + 1;
  const { numUpdatedRows } = await db
    .updateTable("payslip_receipt")
    .set({ ...changes, status, version, updated_at: now, updated_by: userId })
    .where("id", "=", receipt.id)
    .where("version", "=", receipt.version)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) throw payslipRefusals.changed();
  return version;
};

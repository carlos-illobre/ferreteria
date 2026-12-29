// RF-RS-04 RF-RS-62 ADR-0061 §4: approving and issuing work the receipt out again: it has to be the one that was seen, with nothing missing
// nor proposed.
import type { ReceiptLine } from "../shared/receiptViews";
import { isOutdated } from "./isOutdated";
import type { StoredReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { requireSettled } from "./requireSettled";
import { type WorkedReceipt, workReceipt } from "./workReceipt";

export const requireSame = async (
  { db }: PayslipWrite,
  receipt: StoredReceipt,
): Promise<WorkedReceipt & { lines: ReceiptLine[] }> => {
  const worked = await workReceipt(db, receipt);
  requireSettled(worked.settled);
  if (isOutdated(receipt.worked, worked)) throw payslipRefusals.outdated();
  return worked as WorkedReceipt & { lines: ReceiptLine[] };
};

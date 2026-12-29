// RF-RS-25 ADR-0061 §4: a receipt someone is about to act on: it is there, nobody changed it since they opened it, and the step can be
// done from the state it is in.
import type { Selectable } from "kysely";
import { nextStatus, type ReceiptStatus, type ReceiptStep } from "../shared/receiptSteps";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import type { PayslipTables } from "./tables";

export type StoredReceipt = Selectable<PayslipTables["payslip_receipt"]>;

export interface AskedReceipt {
  id: string;
  // The version on the screen.
  seen: number;
}

export interface OpenedReceipt {
  receipt: StoredReceipt;
  // The state the step leaves it in.
  status: ReceiptStatus;
}

export const openReceipt = async (
  { db }: PayslipWrite,
  { id, seen }: AskedReceipt,
  step: ReceiptStep,
): Promise<OpenedReceipt> => {
  const receipt = await db.selectFrom("payslip_receipt").selectAll().where("id", "=", id).executeTakeFirst();
  if (!receipt) throw payslipRefusals.notFound();
  if (receipt.version !== seen) throw payslipRefusals.changed();
  const status = nextStatus(step, receipt.status);
  if (status === null) throw payslipRefusals.wrongStep();
  return { receipt, status };
};

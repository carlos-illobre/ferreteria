// RF-RS-25 RF-RS-51 ADR-0061 §4: the steps of a receipt that change nothing written in it. They answer the new version.
import { type AskedReceipt, openReceipt } from "./openReceipt";
import type { PayslipWrite } from "./payslipWrite";
import { writeReceipt } from "./writeReceipt";

// «Pasar a revisar»: also with something missing, which the accountant fills in.
export const sendToReview = async (write: PayslipWrite, asked: AskedReceipt): Promise<number> =>
  writeReceipt(write, await openReceipt(write, asked, "sendToReview"));

export const backToDraft = async (write: PayslipWrite, asked: AskedReceipt): Promise<number> =>
  writeReceipt(write, await openReceipt(write, asked, "backToDraft"), {
    approved_at: null,
    approved_by: null,
  });

// Only a draft goes away; what was issued stays (RF-RS-51).
export const deleteDraft = async (write: PayslipWrite, asked: AskedReceipt): Promise<void> => {
  const { receipt } = await openReceipt(write, asked, "delete");
  await write.db.deleteFrom("payslip_receipt").where("id", "=", receipt.id).execute();
};

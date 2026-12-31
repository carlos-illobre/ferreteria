// RF-RS-36 ADR-0063: an issued receipt about to be sent, from the version on the screen: whose it is and what its sheet says.
import type { Month } from "../shared/monthTypes";
import { type AskedReceipt, openReceipt } from "./openReceipt";
import type { PayslipSheet } from "./payslipSheet";
import type { PayslipWrite } from "./payslipWrite";

export interface ReceiptToSend {
  employeeId: string;
  month: Month;
  number: number;
  sheet: PayslipSheet;
}

export const receiptToSend = async (write: PayslipWrite, asked: AskedReceipt): Promise<ReceiptToSend> => {
  const { receipt } = await openReceipt(write, asked, "send");
  return {
    employeeId: receipt.employee_id,
    month: receipt.month as Month,
    number: Number(receipt.number),
    sheet: JSON.parse(String(receipt.sheet)) as PayslipSheet,
  };
};

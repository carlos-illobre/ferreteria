// RF-RS-36 RF-RS-39 ADR-0061 §5: an issued receipt as it leaves by a way others may open: drawn from its own picture and closed with the employee's DNI, which their CUIL
// has inside. It only stops a casual reader. That version is not kept.
import type { Month } from "../shared/monthTypes";
import { type AskedReceipt, openReceipt } from "./openReceipt";
import type { PayslipSheet } from "./payslipSheet";
import type { PayslipWrite } from "./payslipWrite";
import { bothCopies, pdfOf } from "./printReceipt";

export interface LockedReceipt {
  pdf: Buffer;
  employeeId: string;
  month: Month;
  number: number;
  sheet: PayslipSheet;
}

// As people write it: one of seven figures has no zero in front.
export const dniOf = (taxId: string): string => String(Number(taxId.replace(/\D/g, "").slice(2, 10)));

export const lockedReceipt = async (write: PayslipWrite, asked: AskedReceipt): Promise<LockedReceipt> => {
  const { receipt } = await openReceipt(write, asked, "send");
  const sheet = JSON.parse(String(receipt.sheet)) as PayslipSheet;
  const print = { copies: bothCopies, stamp: null, now: String(receipt.issued_at) };
  return {
    pdf: await pdfOf(sheet, receipt.logo, { ...print, password: dniOf(sheet.employee.taxId) }),
    ...{
      employeeId: receipt.employee_id,
      month: receipt.month as Month,
      number: Number(receipt.number),
      sheet,
    },
  };
};

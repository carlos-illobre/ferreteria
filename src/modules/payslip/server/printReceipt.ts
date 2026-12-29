// RF-RS-32 to RF-RS-35 ADR-0061 §5: a receipt's sheet and its PDF, from what was worked out.
import type { ReceiptLine } from "../shared/receiptViews";
import { type Issuing, wholeHeading } from "./headingOf";
import type { PayslipSheet } from "./payslipSheet";
import { renderPayslip } from "./renderPayslip";
import { sheetOf } from "./sheetOf";
import type { WorkedReceipt } from "./workReceipt";

export interface Print {
  // «Original, para firmar».
  copies: readonly string[];
  stamp: string | null;
  // The hour it says it was made.
  now: string;
  // What opens it; without one, anybody.
  password?: string;
}
// Two alike: one is signed and stays in the business, the other is the employee's (RF-RS-41).
export const bothCopies = ["Original, para firmar", "Copia para el empleado"];

// logo: in base64.
export const pdfOf = async (
  sheet: PayslipSheet,
  logo: string | null,
  { now, ...print }: Print,
): Promise<Buffer> => {
  const png = logo === null ? null : new Uint8Array(Buffer.from(logo, "base64"));
  return renderPayslip(sheet, { ...print, logo: png, madeAt: new Date(now) });
};

export const sheetFor = (
  { settled, lines, heading }: WorkedReceipt & { lines: ReceiptLine[] },
  issuing: Issuing | null,
): PayslipSheet => sheetOf(settled.facts, lines, wholeHeading(heading, issuing));

// RF-RS-26: what is typed over a line, signed as the line is; null while it cannot be saved. It is typed without a sign: a deduction, or
// what an absence takes, is said by the line itself.
import type { ReceiptLine } from "@modules/payslip/shared/receiptViews";
import type { CorrectLine } from "@shared/payslips/types";
import { typedHundredths } from "./typedHundredths";

export const isLess = ({ cents, calculated }: ReceiptLine): boolean => cents < 0 || calculated < 0;

export const correctionOf = (
  line: ReceiptLine,
  typed: { amount: string; reason: string },
): CorrectLine["correction"] | null => {
  const amount = typedHundredths(typed.amount);
  const reason = typed.reason.trim();
  if (amount === null || reason === "") return null;
  return { line: line.id, written: { cents: isLess(line) ? 0 - amount : amount, reason } };
};

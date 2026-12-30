// RF-RS-43: how the PDF of a receipt is called once downloaded.
import type { ReceiptRow } from "@modules/payslip/shared/receiptViews";
import { monthText } from "./monthText";
import { plainName } from "@shared/payslips/plainName";

export const receiptFileName = ({
  number,
  employeeName,
  month,
}: Pick<ReceiptRow, "number" | "employeeName" | "month">): string => {
  const parts = [`Recibo ${String(number)}`, plainName(employeeName), monthText(month)];
  // No device takes these in a file's name.
  return `${parts.join(" - ").replace(/[\\/:*?"<>|]/g, "-")}.pdf`;
};

// CU-26: whose receipt a window is about, of which month and, once issued, its number.
import type { ReceiptRow } from "@modules/payslip/shared/receiptViews";
import { monthText } from "./monthText";
import { plainName } from "@shared/payslips/plainName";

export const subtitleOf = ({
  employeeName,
  month,
  number,
}: Pick<ReceiptRow, "employeeName" | "month" | "number">): string =>
  [plainName(employeeName), monthText(month), ...(number === null ? [] : [`N.º ${Number(number)}`])].join(
    " · ",
  );

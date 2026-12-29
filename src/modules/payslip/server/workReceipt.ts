// RF-RS-13 RF-RS-26 ADR-0061 §4: a receipt's month worked out now, from what is stored of the employee and what was written in the receipt.
import type { Kysely } from "kysely";
import type { MonthNews, NoLines } from "../shared/monthTypes";
import type { Corrections, ReceiptLine } from "../shared/receiptViews";
import type { MonthAmounts, SettledMonth } from "../shared/settleMonth";
import { withIncomeTax } from "../shared/withIncomeTax";
import type { SeenHeading } from "./headingOf";
import { howText } from "../shared/howText";
import type { StoredReceipt } from "./openReceipt";
import { readHeading } from "./readHeading";
import { settledMonthOf } from "./settledMonthOf";
import type { PayslipTables } from "./tables";
import { unitText } from "../shared/unitText";

export type Written = Pick<StoredReceipt, "employee_id" | "month" | "news" | "amounts" | "corrections">;

export interface WorkedReceipt extends Pick<NoLines, "missing" | "problems"> {
  settled: SettledMonth;
  lines: ReceiptLine[] | null;
  heading: SeenHeading;
  // In base64.
  logo: string | null;
}

// What was seen of a receipt, as it is stored: its lines and who it is of.
export type SeenReceipt = Pick<WorkedReceipt, "lines" | "heading">;
export const seenOf = ({ lines, heading }: WorkedReceipt): string =>
  JSON.stringify({ lines, heading } satisfies SeenReceipt);

const centsOf = (corrections: Corrections): Record<string, number> =>
  Object.fromEntries(Object.entries(corrections).map(([line, { cents }]) => [line, cents]));

export const workReceipt = async (db: Kysely<PayslipTables>, written: Written): Promise<WorkedReceipt> => {
  const { employee_id: employeeId, month } = written;
  const settled = await settledMonthOf(db, employeeId, {
    month,
    news: JSON.parse(written.news) as MonthNews,
    amounts: JSON.parse(written.amounts) as MonthAmounts,
    corrections: centsOf(JSON.parse(written.corrections) as Corrections),
  });
  const { facts } = settled;
  const { lines, missing, problems } = withIncomeTax(facts);
  const { heading, logo, category } = await readHeading(db, employeeId, facts);
  return {
    ...{ settled, missing: missing ?? [], problems: problems ?? [] },
    ...{ heading, logo },
    lines:
      lines &&
      lines.map((line) => ({
        ...{ ...line, unit: unitText(facts, line), how: howText({ facts, line, category }) },
      })),
  };
};

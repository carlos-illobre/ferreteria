// RF-RS-13 RF-RS-26 ADR-0061 §4: a receipt's month worked out now, from what is stored of the employee and what was written in the receipt.
import type { Kysely } from "kysely";
import type { NoLines } from "../shared/monthTypes";
import type { ReceiptLine } from "../shared/receiptViews";
import type { MonthAmounts, SettledMonth } from "../shared/settleMonth";
import { settleWritten } from "../shared/writtenFor";
import { withIncomeTax } from "../shared/withIncomeTax";
import type { SeenHeading } from "./headingOf";
import { howText } from "../shared/howText";
import type { StoredReceipt } from "./openReceipt";
import { readHeading } from "./readHeading";
import { readRecord } from "./readRecord";
import type { PayslipTables } from "./tables";
import { unitText } from "../shared/unitText";
import { writtenMonth } from "./writtenMonth";

export type Written = Pick<StoredReceipt, "employee_id" | "month" | "news" | "amounts" | "corrections">;

export interface WorkedReceipt extends Pick<NoLines, "missing" | "problems"> {
  // With the written amounts that still stand.
  settled: SettledMonth & { amounts: MonthAmounts };
  lines: ReceiptLine[] | null;
  heading: SeenHeading;
  // In base64.
  logo: string | null;
}

// What was seen of a receipt, as it is stored: its lines and who it is of.
export type SeenReceipt = Pick<WorkedReceipt, "lines" | "heading">;
export const seenOf = ({ lines, heading }: WorkedReceipt): string =>
  JSON.stringify({ lines, heading } satisfies SeenReceipt);

export const workReceipt = async (db: Kysely<PayslipTables>, written: Written): Promise<WorkedReceipt> => {
  const { employee_id: employeeId, month } = written;
  const settled = settleWritten(await readRecord(db, employeeId), { month, ...writtenMonth(written) });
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

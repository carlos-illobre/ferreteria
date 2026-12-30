// What the module's reads answer of the receipts (ADR-0061 §1 §4). Amounts in cents.
import type { FactProblem, Month, MonthNews, WorkedLine } from "./monthTypes";
import type { PendingDatum } from "./pendingData";
import type { ReceiptStatus } from "./receiptSteps";
import type { MonthAmounts } from "./settleMonth";
import type { PayslipTotals } from "./types";

// A line with its «Unidad» and where it comes from, in words.
export type ReceiptLine = WorkedLine & { unit: string; how: string };

export interface Correction {
  cents: number;
  reason: string;
  // Who wrote it (the host's user id) and when.
  by: string;
  at: string;
}
export type Corrections = Readonly<Record<string, Correction>>;

export interface ReceiptRow {
  id: string;
  version: number;
  employeeId: string;
  // As the receipt says it once issued; until then, as it is now.
  employeeName: string;
  businessId: string;
  month: Month;
  status: ReceiptStatus;
  number: string | null;
  // Null while something is missing to know it (RF-RS-04).
  net: number | null;
  issuedOn: string | null;
  signedOn: string | null;
  // The number of the voided one it takes the place of (RF-RS-31).
  replaces: string | null;
}

export interface ReceiptDetail extends ReceiptRow {
  news: MonthNews;
  amounts: MonthAmounts;
  corrections: Corrections;
  lines: ReceiptLine[] | null;
  totals: PayslipTotals | null;
  voidReason: string | null;
  // What still stops its approval; of an issued one, nothing.
  pending: PendingDatum["setting"][];
  missing: string[];
  problems: FactProblem[];
  // The data changed since it was worked out: it has to be worked out again (CU-26).
  isOutdated: boolean;
  // What is asked of the month, in order; of an issued one, nothing.
  askedNews: (keyof MonthNews)[];
  askedAmounts: (keyof MonthAmounts)[];
  // Of those, the ones that have no place in the month any more.
  strayAmounts: (keyof MonthAmounts)[];
  // RF-RS-19: what the law does not order takes more than 20 %.
  hasHighDeductions: boolean;
  // RF-RS-28: of an approved one, the number it would take now; somebody else may take it first.
  nextNumber: string | null;
  // RF-RS-31: a voided one in whose place another can still be made.
  canMakeAnother: boolean;
}

export interface MonthToMake {
  month: Month;
  // How many wait for theirs.
  count: number;
}

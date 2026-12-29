// RF-RS-16 RF-RS-32: the sheet of a receipt, written from the lines as they were worked out: nobody types a base or an amount again.
import { amountInWords } from "../shared/amountInWords";
import { costGroups } from "../shared/costGroups";
import type { MonthFacts, WorkedLine } from "../shared/monthTypes";
import { totalsOf } from "../shared/totalsOf";
import type { LineKind } from "../shared/types";
import type { PayslipSheet, SheetRow } from "./payslipSheet";
import { unitText } from "../shared/unitText";

export type SheetHeading = Omit<PayslipSheet, "rows" | "totals" | "groups" | "netInWords">;

// What the agreement asks for goes under its own title.
const ofAgreement = new Set(["agreementHealth", "training", "retirement", "agreementLife"]);

export const sheetOf = (
  facts: MonthFacts,
  lines: readonly WorkedLine[],
  heading: SheetHeading,
): PayslipSheet => {
  const rowsWhere = (isAsked: (line: WorkedLine) => boolean): SheetRow[] =>
    lines.filter(isAsked).map((line) => ({
      ...{ name: line.name, unit: unitText(facts, line), base: line.base, cents: line.cents },
    }));
  const rowsOf = (kind: LineKind): SheetRow[] => rowsWhere((line) => line.kind === kind);
  const totals = totalsOf(lines);
  return {
    ...heading,
    rows: {
      employer: rowsWhere(({ id, kind }) => kind === "employer" && !ofAgreement.has(id)),
      agreement: rowsWhere(({ id }) => ofAgreement.has(id)),
      ...{ taxable: rowsOf("taxable"), nonTaxable: rowsOf("nonTaxable"), deductions: rowsOf("deduction") },
    },
    ...{ totals, groups: costGroups(lines), netInWords: amountInWords(totals.net) },
  };
};

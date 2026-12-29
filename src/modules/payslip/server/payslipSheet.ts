// RF-RS-07 RF-RS-32 RF-RS-33 ADR-0061 §5: what one receipt writes on its sheet. Dates and texts come ready to read; amounts, in cents.
import type { CostShare } from "../shared/costGroups";
import type { PayslipTotals } from "../shared/types";

export interface SheetRow {
  name: string;
  // «11,00 %», «6 h», «Fijo».
  unit: string;
  base: number;
  cents: number;
}

export interface SheetRows {
  // What the business pays by law, and by the agreement.
  employer: readonly SheetRow[];
  agreement: readonly SheetRow[];
  taxable: readonly SheetRow[];
  nonTaxable: readonly SheetRow[];
  // Positive: the sheet writes the minus.
  deductions: readonly SheetRow[];
}

export interface PayslipSheet {
  // Null until it is issued.
  number: string | null;
  issuedOn: string | null;
  business: { tradeName: string | null; legalName: string; taxId: string; address: string };
  employee: {
    name: string;
    taxId: string;
    file: string;
    startedOn: string;
    seniority: string;
    category: string;
    hours: string;
  };
  month: string;
  year: string;
  paidAt: string;
  paidOn: string;
  // The last deposit of contributions: day, period and bank.
  lastDeposit: string;
  rows: SheetRows;
  totals: PayslipTotals;
  groups: readonly CostShare[];
  netInWords: string;
}

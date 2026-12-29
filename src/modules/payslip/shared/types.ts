// ADR-0061 §2: the lines of a receipt. Every amount is a whole number of cents.

// What a line does to the salary: it is paid and pays contributions (taxable), it is paid and does not (nonTaxable),
// it is taken off (deduction), or the business pays it on top (employer).
export type LineKind = "taxable" | "nonTaxable" | "deduction" | "employer";

export interface PayslipLine {
  // The concept, unique in a receipt.
  id: string;
  kind: LineKind;
  // Positive in what it is: a deduction of 100 is 100. Negative only for what lowers a paid line (an absence).
  cents: number;
}

export interface PayslipTotals {
  taxable: number;
  nonTaxable: number;
  // What is paid before the deductions.
  gross: number;
  deductions: number;
  // What the employee receives.
  net: number;
  employer: number;
  // What the month costs the business: the gross and what it pays on top.
  cost: number;
}

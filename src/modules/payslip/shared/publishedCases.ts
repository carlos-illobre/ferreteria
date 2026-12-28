// RF-RS-17 ADR-0061 §2: worked receipts the sums are checked against, line by line. Amounts in cents.
// Only for tests: no code of the application reads them.
import type { LineKind, PayslipLine, PayslipTotals } from "./types";

export interface PublishedCase {
  name: string;
  // Where it comes from.
  source: string;
  lines: PayslipLine[];
  totals: PayslipTotals;
}

const linesOf = (kind: LineKind, amounts: Record<string, number>): PayslipLine[] =>
  Object.entries(amounts).map(([id, cents]) => ({ id, kind, cents }));

// Ignacio Online's model receipt for shop workers after Decreto 407/2026, Anexo III: Administrativo A, full time, 10
// years, May 2026. Not official: it checks the sums, not how each line is classified.
const model: PublishedCase = {
  name: "Ignacio Online, May 2026",
  source: "https://www.ignacioonline.com.ar/nuevo-recibo-de-sueldo-ejemplo-para-empleados-de-comercio/",
  lines: [
    ...linesOf("taxable", { basic: 110812200, seniority: 11081220, attendance: 10157785 }),
    ...linesOf("nonTaxable", {
      ...{ raise: 10000000, raiseSeniority: 1000000, raiseAttendance: 916667 },
      ...{ recovery: 2000000, recoverySeniority: 200000, recoveryAttendance: 183333 },
    }),
    ...linesOf("deduction", {
      ...{ pension: 14525633, pami: 3961536, health: 4390536 },
      ...{ union: 2927024, federation: 731756 },
    }),
    ...linesOf("employer", {
      ...{ workRisk: 4567036, socialSecurity: 23463151, employerHealth: 8781072, lifeInsurance: 42462 },
      ...{ agreementHealth: 2800000, training: 556794, retirement: 2112819, agreementLife: 638100 },
    }),
  ],
  totals: {
    ...{ taxable: 132051205, nonTaxable: 14300000, gross: 146351205, deductions: 26536485 },
    ...{ net: 119814720, employer: 42961434, cost: 189312639 },
  },
};

// docs/analisis/recibos-de-sueldo.md §4, worked by hand: Vendedor B, full time, 5 years, December 2026.
const byHand: PublishedCase = {
  name: "by hand, December 2026",
  source: "docs/analisis/recibos-de-sueldo.md §4",
  lines: [
    ...linesOf("taxable", { basic: 132309100, seniority: 6615455, attendance: 11577046 }),
    ...linesOf("nonTaxable", { raise: 10000000, raiseSeniority: 500000, raiseAttendance: 875000 }),
    ...linesOf("deduction", {
      ...{ pension: 16555176, pami: 4515048, health: 4856298 },
      ...{ union: 3237532, federation: 809383 },
    }),
  ],
  totals: {
    ...{ taxable: 150501601, nonTaxable: 11375000, gross: 161876601, deductions: 29973437 },
    ...{ net: 131903164, employer: 0, cost: 161876601 },
  },
};

export const publishedCases: PublishedCase[] = [model, byHand];

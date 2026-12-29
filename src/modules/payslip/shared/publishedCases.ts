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

// The same site's receipt of November 2026: Administrativo A, 10 years, a holiday worked and two at home, and the only
// sum of the agreement of October, which nothing counts.
const november: PublishedCase = {
  name: "Ignacio Online, November 2026",
  source:
    "https://tributum.news/liquidacion-noviembre-2026-para-empleados-de-comercio-aumento-del-19-y-una-suma-no-remunerativa-de-25-000-ejemplo-paso-a-paso/",
  lines: [
    ...linesOf("taxable", {
      ...{ basic: 124666400, seniority: 12466640, attendance: 11427753 },
      ...{ holidayOff: -9904053, holidayOffPaid: 11884863, holiday: 5942432 },
    }),
    ...linesOf("nonTaxable", {
      ...{ raise: 10000000, raiseSeniority: 1000000, raiseAttendance: 916667 },
      ...{ recovery: 2000000, recoverySeniority: 200000, recoveryAttendance: 183333 },
      ...{ holidayFixed: 572000, onlyOnce: 2500000 },
    }),
    ...linesOf("deduction", {
      ...{ pension: 17213244, pami: 4694521, health: 5140681 },
      ...{ union: 3427121, federation: 856780 },
    }),
    ...linesOf("employer", {
      ...{ workRisk: 5341681, socialSecurity: 28041060, employerHealth: 10281362, lifeInsurance: 42462 },
      ...{ agreementHealth: 2800000, training: 616724, retirement: 2503745, agreementLife: 720381 },
    }),
  ],
  totals: {
    ...{ taxable: 156484035, nonTaxable: 17372000, gross: 173856035, deductions: 31332347 },
    ...{ net: 142523688, employer: 50347415, cost: 224203450 },
  },
};

// And December 2026: a holiday worked and one at home. The page shows only this part of the receipt.
const december: PublishedCase = {
  name: "Ignacio Online, December 2026",
  source: "https://www.ignacioonline.com.ar/empleados-de-comercio-liquidacion-diciembre-2026/",
  lines: [
    ...linesOf("taxable", {
      ...{ basic: 129168000, seniority: 12916800, attendance: 11840400 },
      ...{ holidayOff: -5130840, holidayOffPaid: 6157008, holiday: 6157008 },
    }),
    ...linesOf("nonTaxable", {
      ...{ raise: 8000000, raiseSeniority: 800000, raiseAttendance: 733333 },
      ...{ recovery: 2000000, recoverySeniority: 200000, recoveryAttendance: 183333, holidayFixed: 476667 },
    }),
    ...linesOf("deduction", {
      ...{ pension: 17721921, pami: 4833251, health: 5205051 },
      ...{ union: 3470034, federation: 867509 },
    }),
  ],
  totals: {
    ...{ taxable: 161108376, nonTaxable: 12393333, gross: 173501709, deductions: 32097766 },
    ...{ net: 141403943, employer: 0, cost: 173501709 },
  },
};

// docs/analisis/recibos-de-sueldo.md §4, worked by hand: Vendedor B, full time, 5 years, December 2026.
const byHand: PublishedCase = {
  name: "by hand, December 2026",
  source: "docs/analisis/recibos-de-sueldo.md §4",
  lines: [
    ...linesOf("taxable", { basic: 132309100, seniority: 6615455, attendance: 11577046 }),
    ...linesOf("nonTaxable", {
      ...{ raise: 8000000, raiseSeniority: 400000, raiseAttendance: 700000 },
      ...{ recovery: 2000000, recoverySeniority: 100000, recoveryAttendance: 175000 },
    }),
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

export const publishedCases = { may: model, november, december, byHand } satisfies Record<
  string,
  PublishedCase
>;

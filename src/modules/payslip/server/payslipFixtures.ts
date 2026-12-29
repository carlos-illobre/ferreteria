// Only for tests: the three receipts whose look is approved (docs/ux/referencias/recibo-de-sueldo), with invented people and an
// invented business, and what is inside a PDF.
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { amountInWords } from "../shared/amountInWords";
import sheets from "./approvedSheets.json";
import type { PayslipSheet, SheetRow } from "./payslipSheet";
import type { PrintOptions } from "./renderPayslip";

const fileAt = (path: string): Buffer => readFileSync(new URL(path, import.meta.url));

export const approvedLogo = fileAt("./approvedLogo.png");

const optionsOf = (copies: string[], stamp: string | null): PrintOptions => ({
  ...{ copies, stamp, logo: approvedLogo, madeAt: new Date("2027-01-04T12:00:00Z") },
});

const referenceAt = (name: string): Buffer =>
  fileAt(`../../../../docs/ux/referencias/recibo-de-sueldo/recibo-${name}.pdf`);

export interface Approved {
  name: string;
  sheet: PayslipSheet;
  options: PrintOptions;
  file: Buffer;
}
export const issued: Approved = {
  ...{ name: "emitido", sheet: sheets.issued as PayslipSheet, file: referenceAt("emitido") },
  options: optionsOf(["Original, para firmar", "Copia para el empleado"], null),
};
export const approved: readonly Approved[] = [
  issued,
  {
    ...{ name: "borrador", sheet: sheets.draft as PayslipSheet, file: referenceAt("borrador") },
    options: optionsOf(["Sin valor"], "Borrador, sin valor"),
  },
  {
    ...{ name: "anulado", sheet: sheets.voided as PayslipSheet, file: referenceAt("anulado") },
    options: optionsOf(["Copia para el empleado"], "Anulado"),
  },
];

// With 16 invented lines more, it goes on in a second sheet; the approved file is one copy of it.
const more = Array.from({ length: 16 }, (_, at) => ({
  ...{ name: `Concepto inventado ${at + 1}`, unit: "1", base: 1_000_000, cents: 1_000_000 },
}));
const added = 16_000_000;
const { totals: usual, rows: usualRows } = issued.sheet;
export const inTwoSheets: Approved = {
  ...{ name: "en-dos-hojas", file: referenceAt("en-dos-hojas") },
  sheet: {
    ...{ ...issued.sheet, rows: { ...usualRows, taxable: [...usualRows.taxable, ...more] } },
    netInWords: amountInWords(usual.net + added),
    totals: {
      ...{ ...usual, taxable: usual.taxable + added, gross: usual.gross + added },
      ...{ net: usual.net + added, cost: usual.cost + added },
    },
  },
  options: optionsOf(["Original, para firmar"], null),
};

// Every stream of a PDF, unpacked: what each page draws, the letters it carries and its images.
export const streamsOf = (pdf: Buffer): string[] => {
  const text = pdf.toString("latin1");
  return [...text.matchAll(/\/Length (\d+)[^]*?stream\r?\n/g)].map((found) => {
    const start = found.index + found[0].length;
    const bytes = pdf.subarray(start, start + Number(found[1]));
    const isPacked = found[0].includes("FlateDecode") && !found[0].includes("/Predictor");
    return (isPacked ? inflateSync(bytes) : bytes).toString("latin1");
  });
};

const rows = (count: number, name: string): SheetRow[] =>
  Array.from({ length: count }, (_, at) => ({
    name: `${name} ${at}`,
    unit: "1",
    base: 100,
    cents: 10_000_000,
  }));
// The approved receipt with other lines of pay, and its sums as they should be.
export const withRows = (count: number, name = "Concepto"): Partial<PayslipSheet> => {
  const { totals, rows: usual } = issued.sheet;
  const taxable = count * 10_000_000;
  const gross = taxable + totals.nonTaxable;
  const net = gross - totals.deductions;
  return {
    rows: { ...usual, taxable: rows(count, name) },
    totals: { ...totals, taxable, gross, net, cost: gross + totals.employer },
    netInWords: net < 0 ? "" : amountInWords(net),
  };
};

// Only for tests: the three receipts whose look is approved (docs/ux/referencias/recibo-de-sueldo), with invented people and an
// invented business, and what is inside a PDF.
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import sheets from "./approvedSheets.json";
import type { PayslipSheet } from "./payslipSheet";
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

// RF-RS-32: the receipt's tables: what the business pays, the pay and the deductions, and the net. The rows get a little
// lower, letter included, when there are more than usual; with many, the pay goes on in a second sheet.
import { formatMoney } from "../shared/formatMoney";
import type { PayslipSheet, SheetRow } from "./payslipSheet";
import { inks, sheet, type Pen } from "./pen";

const { left, width } = sheet;
const columns = [width * 0.46, width * 0.16, width * 0.19, width * 0.19] as const;
const edges = [left, left + columns[0], left + columns[0] + columns[1], left + width - columns[3]] as const;

type Row = SheetRow | { title: string };

const usualRow = 11.2;
// Under this the letter is too small to read.
const lowestRow = 9;
// Everything on the sheet but the rows; on the second sheet, without the first table's own.
const restOfSheet = 484;
const restOfSecond = 440;

const firstRows = ({ rows }: PayslipSheet): Row[] => [
  ...rows.employer,
  { title: "Costo derivado del convenio" },
  ...rows.agreement,
];
const secondRows = ({ rows }: PayslipSheet): Row[] => [
  ...[{ title: "Remunerativo" }, ...rows.taxable],
  ...[{ title: "No remunerativo" }, ...rows.nonTaxable],
  { title: "Descuentos" },
  ...rows.deductions.map((row) => ({ ...row, cents: -row.cents })),
];

const rowHeightFor = (count: number, rest: number): number =>
  Math.min(usualRow, (sheet.bottom - rest) / count);

// Whether a receipt needs two sheets. Past what two hold there is no receipt.
export const isTwoSheets = (payslip: PayslipSheet): boolean => {
  const [first, second] = [firstRows(payslip).length, secondRows(payslip).length];
  if (rowHeightFor(first + second, restOfSheet) >= lowestRow) return false;
  if (rowHeightFor(second, restOfSecond) >= lowestRow) return true;
  throw new RangeError(`${second} lines do not fit in the second sheet`);
};

const drawTitles = ({ text, box }: Pen, y: number): number => {
  box([left, y, width], 11, inks.heading);
  ["CONCEPTO", "UNIDAD", "BASE", "MONTO"].forEach((title, at) => {
    const spot = [Number(edges[at]) + 6, y + 2.5, Number(columns[at]) - 12] as const;
    text(title, spot, { weight: "semibold", size: 6, color: inks.soft, align: at ? "right" : "left" });
  });
  return y + 11;
};

const drawRow = ({ text }: Pen, row: Row, { y, scale }: { y: number; scale: number }): void => {
  const at = y + 2 * scale;
  if ("title" in row) {
    text(row.title, [left + 6, at, 300], { weight: "semibold", size: 6.6 * scale, color: inks.soft });
    return;
  }
  [row.name, row.unit, formatMoney(row.base), formatMoney(row.cents)].forEach((words, column) => {
    text(words, [Number(edges[column]) + 6, at, Number(columns[column]) - 12], {
      ...{ size: 7.2 * scale, align: column ? "right" : "left", isOneLine: true },
      weight: column === 3 ? "semibold" : "regular",
    });
  });
};

const drawTable = (pen: Pen, rows: readonly Row[], { y, height }: { y: number; height: number }): number => {
  const start = drawTitles(pen, y);
  rows.forEach((row, at) => {
    drawRow(pen, row, { y: start + at * height, scale: height / usualRow });
  });
  const end = start + rows.length * height + 3;
  pen.doc
    .lineWidth(0.5)
    .rect(left, start, width, end - start)
    .stroke(inks.line);
  for (const x of edges.slice(1)) pen.doc.moveTo(x, start).lineTo(x, end).stroke(inks.line);
  return end;
};

const drawTotal = (pen: Pen, y: number, [label, cents]: readonly [string, number]): number => {
  pen.bar(label, cents, { y, height: 15, size: 7.8, textAt: 3.2 });
  return y + 15;
};

const drawNet = ({ text, box, bar }: Pen, y: number, { totals, netInWords }: PayslipSheet): number => {
  const bold = { weight: "semibold" } as const;
  box([left, y, width], 15, inks.heading);
  text("COMPOSICIÓN SALARIAL", [left + 6, y + 3.6, 120], { weight: "bold", size: 7 });
  text(`Remunerativo: ${formatMoney(totals.taxable)}`, [left + 130, y + 3.6, 130], bold);
  text(`No remunerativo: ${formatMoney(totals.nonTaxable)}`, [left + 262, y + 3.6, 130], bold);
  const deductions = `Descuentos: ${formatMoney(totals.deductions)}`;
  text(deductions, [left + width - 136, y + 3.6, 130], { ...bold, align: "right" });
  bar("SUELDO NETO", totals.net, { y: y + 15, height: 19, size: 9, textAt: 4.5 });
  box([left, y + 34, width], 16);
  text(`Son: ${netInWords}.`, [left + 6, y + 38, width - 12], { ...bold, size: 7.6 });
  return y + 50;
};

// The three ways a sheet is filled: with everything, or half in each of two. Each answers where it ends.
const drawFirst = (pen: Pen, payslip: PayslipSheet, { y, height }: { y: number; height: number }): number => {
  const { totals } = payslip;
  const end = drawTable(pen, firstRows(payslip), {
    ...{ y: drawTotal(pen, y, ["COSTO TOTAL EMPLEADOR", totals.cost]), height },
  });
  return drawTotal(pen, end, ["SUBTOTAL CONTRIBUCIONES EMPLEADOR", totals.employer]);
};
const drawSecond = (
  pen: Pen,
  payslip: PayslipSheet,
  { y, height }: { y: number; height: number },
): number => {
  const start = drawTotal(pen, y, ["SUELDO BRUTO", payslip.totals.gross]);
  return drawNet(pen, drawTable(pen, secondRows(payslip), { y: start, height }), payslip);
};

export const drawCostRows = (pen: Pen, payslip: PayslipSheet, y: number): number =>
  drawFirst(pen, payslip, { y, height: usualRow });
export const drawPayRows = (pen: Pen, payslip: PayslipSheet, y: number): number =>
  drawSecond(pen, payslip, { y, height: rowHeightFor(secondRows(payslip).length, restOfSecond) });
export const drawAllRows = (pen: Pen, payslip: PayslipSheet, y: number): number => {
  const count = firstRows(payslip).length + secondRows(payslip).length;
  const height = rowHeightFor(count, restOfSheet);
  return drawSecond(pen, payslip, { y: drawFirst(pen, payslip, { y, height }), height });
};

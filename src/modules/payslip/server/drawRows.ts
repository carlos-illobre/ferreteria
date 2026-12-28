// RF-RS-32: the receipt's tables: what the business pays, the pay and the deductions, and the net. The rows get lower, letter
// included, when there are more than usual, so it is always one sheet.
import { formatMoney } from "./formatMoney";
import type { PayslipSheet, SheetRow } from "./payslipSheet";
import { inks, sheet, type Pen } from "./pen";

const { left, width } = sheet;
const columns = [width * 0.46, width * 0.16, width * 0.19, width * 0.19] as const;
const edges = [left, left + columns[0], left + columns[0] + columns[1], left + width - columns[3]] as const;

type Row = SheetRow | { title: string };

const usualRow = 11.2;
const lowestRow = 7;
// Everything on the sheet but the rows.
const restOfSheet = 484;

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

const rowHeightFor = (count: number): number => {
  const height = Math.min(usualRow, (sheet.bottom - restOfSheet) / count);
  if (height < lowestRow) throw new RangeError(`${count} lines do not fit in one sheet`);
  return height;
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
      ...{ size: 7.2 * scale, align: column ? "right" : "left" },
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

export const drawRows = (pen: Pen, payslip: PayslipSheet, top: number): number => {
  const { totals } = payslip;
  const [first, second] = [firstRows(payslip), secondRows(payslip)];
  const height = rowHeightFor(first.length + second.length);
  let y = drawTotal(pen, top, ["COSTO TOTAL EMPLEADOR", totals.cost]);
  y = drawTable(pen, first, { y, height });
  y = drawTotal(pen, y, ["SUBTOTAL CONTRIBUCIONES EMPLEADOR", totals.employer]);
  y = drawTotal(pen, y, ["SUELDO BRUTO", totals.gross]);
  y = drawTable(pen, second, { y, height });
  return drawNet(pen, y, payslip);
};

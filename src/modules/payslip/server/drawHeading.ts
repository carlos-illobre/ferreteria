// RF-RS-07 RF-RS-32 RF-RS-33: the top of the receipt: the business, the receipt's number, and the boxes with the data of the
// employee, the job and the payment. It answers where it ends.
import { formatMoney } from "../shared/formatMoney";
import type { PayslipSheet } from "./payslipSheet";
import { inks, sheet, type Pen } from "./pen";

const { left, width } = sheet;
const top = 34;
const headingHeight = 58;
const cellsHeight = 25;

type Cell = readonly [label: string, value: string, share: number];

const drawBusiness = ({ doc, text }: Pen, { business }: PayslipSheet, logo: Uint8Array | null): void => {
  if (logo) doc.image(Buffer.from(logo), left + 8, top + 8, { fit: [42, 42] });
  const x = left + (logo ? 60 : 8);
  // The legal name is always there, also when a trade name goes on top.
  text(business.tradeName ?? business.legalName, [x, top + 8, 260], { weight: "bold", size: 13 });
  if (business.tradeName) text(business.legalName, [x, top + 26, 260], { weight: "semibold", size: 8 });
  text(`CUIT ${business.taxId}`, [x, top + 37, 260], { size: 7.5 });
  text(business.address, [x, top + 47, 290], { size: 7, color: inks.soft });
};

const drawNumber = ({ text }: Pen, { number, issuedOn }: PayslipSheet, copy: string): void => {
  const x = left + width - 168;
  const soft = { size: 7.5, color: inks.soft, align: "right" } as const;
  text("RECIBO DE SUELDO", [x, top + 8, 160], { weight: "bold", size: 10, align: "right" });
  const name = number ? `N.º ${number}` : "Borrador";
  text(name, [x, top + 22, 160], { weight: "semibold", size: 8.5, align: "right" });
  text(issuedOn ? `Emitido el ${issuedOn}` : "Sin emitir", [x, top + 34, 160], soft);
  text(copy, [x, top + 45, 160], soft);
};

const drawCells = ({ text, box }: Pen, y: number, cells: readonly Cell[]): void => {
  let x: number = left;
  for (const [label, value, share] of cells) {
    const cellWidth = width * share;
    box([x, y, cellWidth], 11, inks.heading);
    text(label, [x + 4, y + 2.5, cellWidth - 6], { weight: "semibold", size: 6, color: inks.soft });
    box([x, y + 11, cellWidth], cellsHeight - 11);
    text(value, [x + 4, y + 13.5, cellWidth - 6], { weight: "semibold", size: 7.6 });
    x += cellWidth;
  }
};

const cellsOf = ({ employee, month, year, totals, ...rest }: PayslipSheet): Cell[][] => [
  [
    ["APELLIDO Y NOMBRE", employee.name, 0.3],
    ["C.U.I.L.", employee.taxId, 0.18],
    ["LEGAJO", employee.file, 0.1],
    ["MES", month, 0.14],
    ["AÑO", year, 0.1],
    ["SUELDO BRUTO", formatMoney(totals.gross), 0.18],
  ],
  [
    ["FECHA DE INGRESO", employee.startedOn, 0.15],
    ["ANTIGÜEDAD", employee.seniority, 0.12],
    ["CATEGORÍA LABORAL", employee.category, 0.45],
    ["JORNADA", employee.hours, 0.28],
  ],
  [
    ["LUGAR DE PAGO", rest.paidAt, 0.36],
    ["FECHA DE PAGO", rest.paidOn, 0.16],
    ["ÚLTIMO DEPÓSITO DE APORTES", rest.lastDeposit, 0.48],
  ],
];

export const drawHeading = (
  pen: Pen,
  payslip: PayslipSheet,
  { logo, copy }: { logo: Uint8Array | null; copy: string },
): number => {
  pen.box([left, top, width], headingHeight);
  drawBusiness(pen, payslip, logo);
  drawNumber(pen, payslip, copy);
  const bands = cellsOf(payslip);
  bands.forEach((cells, band) => {
    drawCells(pen, top + headingHeight + band * cellsHeight, cells);
  });
  return top + headingHeight + bands.length * cellsHeight;
};

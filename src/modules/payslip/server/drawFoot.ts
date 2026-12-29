// RF-RS-33: the place for the two signatures.
import type { PayslipSheet } from "./payslipSheet";
import { inks, sheet, type Pen } from "./pen";

const { left, width } = sheet;
const half = (width - 60) / 2;

export const drawFoot = ({ doc, text }: Pen, top: number, { business }: PayslipSheet): void => {
  const y = top + 42;
  const [first, second] = [left + 10, left + 50 + half];
  doc
    .lineWidth(0.6)
    .strokeColor(inks.text)
    .moveTo(first, y)
    .lineTo(first + half, y)
    .stroke();
  doc
    .moveTo(second, y)
    .lineTo(second + half, y)
    .stroke();
  const soft = { size: 6.6, color: inks.soft, align: "center" } as const;
  text("Firma del empleador", [first, y + 4, half], { size: 7, align: "center" });
  text(business.legalName, [first, y + 13, half], soft);
  text("Firma del trabajador", [second, y + 4, half], { size: 7, align: "center" });
  const copy = "Recibí copia fiel de este recibo.  Fecha: ____ /____ /______";
  text(copy, [second, y + 13, half], soft);
};

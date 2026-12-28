// RF-RS-33 RF-RS-35: the place for the two signatures, and what goes across a sheet that is worth nothing.
import type { PayslipSheet } from "./payslipSheet";
import { inks, sheet, type Pen } from "./pen";

const { left, width } = sheet;
const half = (width - 60) / 2;

export const drawFoot = (
  { doc, text }: Pen,
  top: number,
  { business, stamp }: { business: PayslipSheet["business"]; stamp: string | null },
): void => {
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
  if (!stamp) return;
  doc.save().rotate(-32, { origin: [297, 430] });
  doc
    .font("bold")
    .fontSize(stamp.length > 12 ? 58 : 92)
    .fillColor(inks.stamp)
    .fillOpacity(0.13);
  doc.text(stamp, -60, 380, { width: 714, align: "center", lineBreak: false });
  doc.restore().fillOpacity(1);
};

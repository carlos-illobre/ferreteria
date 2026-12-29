// RF-RS-35: what goes across every sheet that is worth nothing.
import { inks, type Pen } from "./pen";

export const drawStamp = ({ doc }: Pen, stamp: string | null): void => {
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

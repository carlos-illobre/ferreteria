// CU-13 RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09
import { countText } from "@modules/es-ar/shared/countText";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { IconName } from "@modules/ui-kit/client/ui/index";
import { isPriceOff, isQuantityOff, type LineCheck } from "@shared/receive/lineCheck";
import type { OpenOrder, ReceivedLine } from "@shared/receive/types";

// How each state of a line is shown.
export const CHECK_LOOK: Record<
  LineCheck,
  { tone: "success" | "urgent" | "brand"; icon: IconName; label: string }
> = {
  ok: { tone: "success", icon: "circle-check", label: "Coincide" },
  diff: { tone: "urgent", icon: "equal-not", label: "Distinto al pedido" },
  new: { tone: "brand", icon: "package-plus", label: "Nuevo" },
};

// RF-VE-18: «2 × 25 kg = 50 kg al stock».
const contentNote = ({ quantity, unitsPerPack, unit }: ReceivedLine, each: number): string => {
  const packs = unitsPerPack > 1 ? `${unitsPerPack} × ` : "";
  const added = formatDecimal(quantity * unitsPerPack * each);
  return `${quantity} × ${packs}${formatDecimal(each)} ${unit} = ${added} ${unit} al stock`;
};

const packNote = (line: ReceivedLine): string => {
  const { quantity, unitsPerPack } = line;
  if (typeof line.content === "number") return contentNote(line, line.content);
  return unitsPerPack > 1 ? `${countText(quantity, "caja")} = ${quantity * unitsPerPack} un. al stock` : "";
};

// The line under the state: why it is not «Coincide», or how many units a box adds.
export const lineNote = (line: ReceivedLine, order: OpenOrder | null): string => {
  if (line.productId === null)
    return line.options.length
      ? "Elegí el producto, o se crea provisorio"
      : "Sin producto: se crea provisorio";
  if (isQuantityOff(line, order)) return `Pediste ${line.orderedQuantity}`;
  if (isPriceOff(line, order)) return `En el pedido: ${formatMoney(Number(line.orderPrice))}`;
  return packNote(line);
};

// Under the quantity: what the order asked for (nothing without an order).
export const orderedNote = ({ orderedQuantity }: ReceivedLine, order: OpenOrder | null): string | null => {
  if (order === null || orderedQuantity === null) return null;
  return orderedQuantity ? `pedido: ${orderedQuantity}` : "no se pidió";
};

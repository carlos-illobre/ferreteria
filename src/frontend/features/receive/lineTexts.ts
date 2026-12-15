// CU-13 RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09
import { countText } from "@lib/format/countText";
import { formatMoney } from "@lib/format/formatMoney";
import type { IconName } from "@lib/ui/index";
import { isPriceOff, isQuantityOff, type LineCheck } from "@shared/receive/lineCheck";
import type { OpenOrder, ReceivedLine } from "@shared/receive/types";

// docs/ux/maqueta/desktop/receive ST: how each state is shown.
export const CHECK_LOOK: Record<
  LineCheck,
  { tone: "success" | "urgent" | "brand"; icon: IconName; label: string }
> = {
  ok: { tone: "success", icon: "circle-check", label: "Coincide" },
  diff: { tone: "urgent", icon: "equal-not", label: "Distinto al pedido" },
  new: { tone: "brand", icon: "package-plus", label: "Nuevo" },
};

const packNote = ({ quantity, unitsPerPack }: ReceivedLine): string =>
  unitsPerPack > 1 ? `${countText(quantity, "caja")} = ${quantity * unitsPerPack} un. al stock` : "";

// The line under the state: why it is not «Coincide», or how many units a box adds.
export const lineNote = (line: ReceivedLine, order: OpenOrder | null): string => {
  if (line.productId === null) return "Sin producto: se crea provisorio";
  if (isQuantityOff(line, order)) return `Pediste ${line.orderedQuantity}`;
  if (isPriceOff(line, order)) return `En el pedido: ${formatMoney(line.orderPrice ?? 0)}`;
  return packNote(line);
};

// Under the quantity: what the order asked for (nothing without an order).
export const orderedNote = ({ orderedQuantity }: ReceivedLine, order: OpenOrder | null): string | null => {
  if (order === null || orderedQuantity === null) return null;
  return orderedQuantity ? `pedido: ${orderedQuantity}` : "no se pidió";
};

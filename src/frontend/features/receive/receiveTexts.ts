// CU-13 RF-CO-06 RF-CO-07 RF-CO-09 RF-IN-09
import { countText } from "@modules/es-ar/shared/countText";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { sumBy } from "@shared/arrays/sumBy";
import { orderAfterReceiving } from "@shared/receive/orderAfterReceiving";
import { unitsToStock } from "@shared/receive/unitsToStock";
import type { OpenOrder, OpenOrderStatus, ReceivedLine } from "@shared/receive/types";

export const ORDER_STATUS: Record<OpenOrderStatus, string> = {
  sent: "Enviado",
  partial: "Recibido parcial",
  received: "Recibido",
};

// «llave» → «llaves», «tornillo» → «tornillos», «metal» → «metales».
const shortPlural = (word: string): string => (/[aeiou]$/i.test(word) ? `${word}s` : `${word}es`);

// «Llegaron 5 llaves de 6 pedidas»: an ordered line that came short.
export const shortText = ({ quantity, orderedQuantity, shortName, isFeminine }: ReceivedLine): string => {
  const ordered = `${orderedQuantity ?? 0} ${isFeminine ? "pedidas" : "pedidos"}`;
  if (quantity === 1) return `Llegó 1 ${shortName} de ${ordered}`;
  return `Llegaron ${quantity} ${shortPlural(shortName)} de ${ordered}`;
};

// «El Suprabond vino a $ 7.128 y en el pedido estaba a $ 6.660» (RF-CO-09).
export const priceText = ({ shortName, isFeminine, price, orderPrice }: ReceivedLine): string =>
  `${isFeminine ? "La" : "El"} ${shortName} vino a ${formatMoney(price)} y en el pedido estaba a ${formatMoney(orderPrice ?? 0)}`;

// «39 un.»; with products sold by the kilo, «39 un. y 50 kg» (RF-VE-18).
export const addedText = (lines: ReceivedLine[], units = "un."): string =>
  new Intl.ListFormat("es-AR").format(
    unitsToStock(lines)
      .filter(({ quantity }, _at, all) => quantity > 0 || all.length === 1)
      .map(({ unit, quantity }) => `${formatDecimal(quantity)} ${unit ?? units}`),
  );

// «4 renglones · 39 un. · $ 187.446».
export const totalText = (lines: ReceivedLine[]): string => {
  const amount = sumBy(lines, ({ quantity, price }) => quantity * price);
  return `${countText(lines.length, "renglón", { many: "renglones" })} · ${addedText(lines)} · ${formatMoney(amount)}`;
};

// What became of the order once the goods were added, and the anomalies it left.
export const doneText = (order: OpenOrder | null, lines: ReceivedLine[], warnings: number): string => {
  const avisos = `${countText(warnings, "aviso")} en Anomalías`;
  if (order === null) return `Se recibió sin pedido · ${avisos}`;
  return `El pedido ${order.id} quedó ${ORDER_STATUS[orderAfterReceiving(lines)].toLowerCase()} · ${avisos}`;
};

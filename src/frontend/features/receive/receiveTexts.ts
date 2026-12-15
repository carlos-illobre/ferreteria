// CU-13 RF-CO-06 RF-CO-07 RF-CO-09 RF-IN-09
import { formatMoney } from "@lib/format/formatMoney";
import { orderAfterReceiving } from "@shared/receive/orderAfterReceiving";
import { unitsToStock } from "@shared/receive/unitsToStock";
import type { OpenOrder, OrderState, ReceivedLine } from "@shared/receive/types";

export const ORDER_STATE: Record<OrderState, string> = {
  sent: "Enviado",
  partiallyReceived: "Recibido parcial",
  received: "Recibido",
};

const plural = (word: string): string => (/[aeiou]$/i.test(word) ? `${word}s` : `${word}es`);

// «Llegaron 5 llaves de 6 pedidas»: an ordered line that came short.
export const shortText = ({ quantity, orderedQuantity, shortName, isFeminine }: ReceivedLine): string => {
  const ordered = `${orderedQuantity ?? 0} ${isFeminine ? "pedidas" : "pedidos"}`;
  if (quantity === 1) return `Llegó 1 ${shortName} de ${ordered}`;
  return `Llegaron ${quantity} ${plural(shortName)} de ${ordered}`;
};

// «El Suprabond vino a $ 7.128 y en el pedido estaba a $ 6.660» (RF-CO-09).
export const priceText = ({ shortName, isFeminine, price, orderPrice }: ReceivedLine): string =>
  `${isFeminine ? "La" : "El"} ${shortName} vino a ${formatMoney(price)} y en el pedido estaba a ${formatMoney(orderPrice ?? 0)}`;

// «4 renglones · 39 un. · $ 187.446».
export const totalText = (lines: ReceivedLine[]): string => {
  const amount = lines.reduce((sum, { quantity, price }) => sum + quantity * price, 0);
  return `${lines.length} renglones · ${unitsToStock(lines)} un. · ${formatMoney(amount)}`;
};

// What became of the order once the goods were added, and the anomalies it left.
export const doneText = (order: OpenOrder | null, lines: ReceivedLine[], warnings: number): string => {
  const avisos = `${warnings} avisos en Anomalías`;
  if (order === null) return `Se recibió sin pedido · ${avisos}`;
  return `El pedido ${order.id} quedó ${ORDER_STATE[orderAfterReceiving(lines)].toLowerCase()} · ${avisos}`;
};

// How a received line compares with its order (CU-13, RF-CO-07..09).
import { isPriceBefore } from "./isPriceBefore";
import type { OpenOrder, ReceivedLine } from "./types";

// How a line compares with the open order (RF-CO-07, RF-CO-08, RF-CO-09): every state but «ok» is an
// anomaly.
export type LineCheck = "ok" | "diff" | "new";

export const isQuantityOff = (line: ReceivedLine, order: OpenOrder | null): boolean =>
  order !== null && line.orderedQuantity !== null && line.quantity !== line.orderedQuantity;

export const isPriceOff = (line: ReceivedLine, order: OpenOrder | null): boolean =>
  order !== null &&
  line.orderPrice !== null &&
  Math.round(line.price) !== Math.round(line.orderPrice) &&
  !isPriceBefore(line.price, line.orderPriceBefore);

export const lineCheck = (line: ReceivedLine, order: OpenOrder | null): LineCheck => {
  if (line.productId === null) return "new";
  return isQuantityOff(line, order) || isPriceOff(line, order) ? "diff" : "ok";
};

import type { OrderState, ReceivedLine } from "./types";

// RF-CO-06: an ordered line that came short leaves the order «recibido parcial».
export const orderAfterReceiving = (lines: ReceivedLine[]): OrderState =>
  lines.some(({ quantity, orderedQuantity }) => orderedQuantity !== null && quantity < orderedQuantity)
    ? "partiallyReceived"
    : "received";

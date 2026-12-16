// The state an order is left in after receiving it (CU-13, RF-CO-06).
import type { OpenOrderStatus, ReceivedLine } from "./types";

// RF-CO-06: an ordered line that came short leaves the order «recibido parcial».
export const orderAfterReceiving = (lines: ReceivedLine[]): OpenOrderStatus =>
  lines.some(({ quantity, orderedQuantity }) => orderedQuantity !== null && quantity < orderedQuantity)
    ? "partial"
    : "received";

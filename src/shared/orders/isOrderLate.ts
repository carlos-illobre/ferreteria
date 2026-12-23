// Whether a sent order is late (CU-12, RF-CO-06).
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import type { Order } from "./types";

// RF-CO-06: a sent order is late once `lateDays` passed since the day it was expected and it has not
// arrived (the days are set in Administración). One partly received is not: something already came.
export const isOrderLate = (
  order: Pick<Order, "status" | "expectedOn">,
  today: string,
  lateDays: number,
): boolean => {
  if (order.status !== "sent" || !order.expectedOn) return false;
  return daysBetween(order.expectedOn, today) >= lateDays;
};

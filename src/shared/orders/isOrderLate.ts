import type { Order } from "./types";

// RF-CO-06: a sent order is late once `lateDays` passed since the day it was expected and it has not
// arrived (the days are set in Administración). One partly received is not: something already came.
export const isOrderLate = (order: Order, today: string, lateDays: number): boolean => {
  if (order.status !== "sent" || !order.expectedOn) return false;
  const expected = new Date(`${order.expectedOn}T00:00:00Z`).getTime();
  const now = new Date(`${today}T00:00:00Z`).getTime();
  return now - expected >= lateDays * 86_400_000;
};

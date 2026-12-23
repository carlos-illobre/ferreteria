// CU-12: an order's days as the screens say them («hoy», «el 05/12»).
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { Order } from "@shared/orders/types";

// «hoy» or «el 05/12».
export const onDay = (day: string, today: string): string => (day === today ? "hoy" : `el ${dayMonth(day)}`);

// When it was made: the day it was sent, or started while it is a draft.
export const madeOn = (order: Order): string => order.sentOn ?? order.createdOn;

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// The «Cuándo» of the list.
export const whenText = (order: Order, today: string, isLate: boolean): string => {
  const expected = order.expectedOn ? dayMonth(order.expectedOn) : "";
  if (isLate) return `Llegaba el ${expected}`;
  const texts: Record<Order["status"], () => string> = {
    draft: () => "Sin enviar",
    sent: () => `Llega el ${expected}`,
    partial: () => order.missing?.short ?? "Llegó una parte",
    received: () => capital(`recibido ${onDay(order.receivedOn ?? today, today)}`),
    cancelled: () => capital(`cancelado ${onDay(order.cancelledOn ?? today, today)}`),
  };
  return texts[order.status]();
};

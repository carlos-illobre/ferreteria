// CU-12: the line under an order's supplier: its number and when it was started or sent.
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { Order } from "@shared/orders/types";
import { onDay } from "./orderDates";

// The line under the supplier: «P-0044 · empezado hoy», «P-0043 · enviado el 08/12», or a new one.
export const madeText = (order: Order, today: string): string => {
  if (order.status === "draft" && !order.lines.length && order.createdOn === today)
    return "Pedido nuevo · empezado hoy";
  if (order.sentOn) return `${order.id} · enviado ${onDay(order.sentOn, today)}`;
  return `${order.id} · empezado ${onDay(order.createdOn, today)}`;
};

// Once sent, when it arrived or is expected.
export const arrivalText = (order: Order): string => {
  if (order.status === "received" && order.receivedOn) return `Llegó el ${dayMonth(order.receivedOn)}`;
  return order.expectedOn ? `Esperado el ${dayMonth(order.expectedOn)}` : "Sin fecha";
};

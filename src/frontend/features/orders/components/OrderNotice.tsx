// CU-12 CU-13 RF-CO-06
import type { JSX } from "preact";
import { Notice, type IconName } from "@lib/ui/index";
import { dayMonth } from "@lib/ui/Calendar/calendarDates";
import type { Order } from "@shared/orders/types";
import { useOrder } from "../useOrder";

interface Look {
  tone: "info" | "urgent" | "error" | "success";
  icon: IconName;
  text: string;
}

const day = (iso: string | null): string => (iso ? dayMonth(iso) : "");

const lookOf = (order: Order, isLate: boolean): Look | null => {
  const looks: Partial<Record<Order["status"], () => Look>> = {
    cancelled: () => ({ tone: "info", icon: "circle-x", text: "Pedido cancelado: ya no se espera." }),
    received: () => ({
      tone: "success",
      icon: "package-check",
      text: `Recibido el ${day(order.receivedOn)}: llegó todo.`,
    }),
    partial: () => ({
      tone: "urgent",
      icon: "package-minus",
      text: `Llegó una parte el ${day(order.receivedOn)}. ${order.missing?.text ?? ""}.`,
    }),
    sent: () =>
      isLate
        ? {
            tone: "error",
            icon: "clock-alert",
            text: `Atrasado: llegaba el ${day(order.expectedOn)}. Enviado el ${day(order.sentOn)}.`,
          }
        : {
            tone: "info",
            icon: "truck",
            text: `Enviado el ${day(order.sentOn)} · llega el ${day(order.expectedOn)}`,
          },
  };
  return looks[order.status]?.() ?? null;
};

// Where the order is, once sent (docs/ux/maqueta order.html renderFoot); nothing while it is a draft.
export const OrderNotice = ({ class: className }: { class?: string | undefined }): JSX.Element | null => {
  const order = useOrder();
  const look = lookOf(order.order.value, order.isLate.value);
  if (!look) return null;
  return (
    <Notice tone={look.tone} icon={look.icon} isInline class={className}>
      {look.text}
    </Notice>
  );
};

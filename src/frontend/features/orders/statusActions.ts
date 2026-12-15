import { saveWithUndo } from "@lib/ui/index";
import { orderTotals } from "@shared/orders/orderTotals";
import type { Order } from "@shared/orders/types";
import { saveOrderSent } from "./api";
import type { ShownOrder } from "./createOrder";
import { keepOrder } from "./keepOrder";

export interface StatusActions {
  // RF-CO-01: an internal record; the supplier gets it as always (docs/ux/maqueta order.html #send).
  markSent: () => void;
  // RF-CO-06: it is no longer awaited.
  cancel: () => void;
}

const sentOf = (draft: Order, today: string): Order => {
  const { net, lines } = orderTotals(draft);
  return { ...draft, status: "sent", sentOn: today, sentTotal: { net, lines } };
};

// Each change of state offers «Deshacer», which puts the order back as it was.
export const statusActions = (store: ShownOrder): StatusActions => {
  const save = (order: Order): void => keepOrder(store, order);
  return {
    markSent: () => {
      store.isSending.value = true;
      void saveOrderSent().then(() => {
        store.isSending.value = false;
        const draft = store.order.value;
        const after = sentOf(draft, store.settings.today);
        saveWithUndo({ save, before: draft, after, text: "Pedido marcado como enviado", isOk: true });
      });
    },
    cancel: () => {
      const before = store.order.value;
      const after: Order = { ...before, status: "cancelled", cancelledOn: store.settings.today };
      saveWithUndo({ save, before, after, text: "Se canceló el pedido" });
    },
  };
};

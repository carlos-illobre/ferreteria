import { showToast } from "@lib/ui/index";
import { orderTotals } from "@shared/orders/orderTotals";
import type { Order } from "@shared/orders/types";
import type { OrderStore } from "./createOrder";
import { keepOrder } from "./keepOrder";

export interface StatusActions {
  // RF-CO-01: an internal record; the supplier gets it as always (docs/ux/maqueta order.html #send).
  markSent: () => void;
  // RF-CO-06: it is no longer awaited.
  cancel: () => void;
}

const changeStatus = (store: OrderStore, order: Order): void => keepOrder(store, order);

const SENDING_MS = 700;

export const statusActions = (store: OrderStore): StatusActions => ({
  markSent: () => {
    store.isSending.value = true;
    setTimeout(() => {
      store.isSending.value = false;
      const draft = store.order.value;
      const { net, lines } = orderTotals(draft);
      const sentOn = store.settings.today;
      changeStatus(store, { ...draft, status: "sent", sentOn, sentTotal: { net, lines } });
      showToast({
        text: "Pedido marcado como enviado",
        isOk: true,
        onUndo: () => changeStatus(store, draft),
      });
    }, SENDING_MS);
  },
  cancel: () => {
    const before = store.order.value;
    changeStatus(store, { ...before, status: "cancelled", cancelledOn: store.settings.today });
    showToast({ text: "Se canceló el pedido", onUndo: () => changeStatus(store, before) });
  },
});

// CU-12 RF-CO-05
// An order with other discounts: a draft's, as any change of it; once sent they are a correction, with its total worked
// out again and «Deshacer».
import { saveWithUndo } from "@modules/ui-kit/client/ui/Toast/saveWithUndo";
import { orderTotals } from "@shared/orders/orderTotals";
import type { Order } from "@shared/orders/types";
import type { ShownOrder } from "./createOrder";
import { keepOrder } from "./keepOrder";

export const keepDiscounts = (store: ShownOrder, after: Order): void => {
  if (after.status === "draft") {
    keepOrder(store, after);
    return;
  }
  const { net, lines } = orderTotals(after);
  saveWithUndo({
    save: (order: Order) => keepOrder(store, order),
    before: store.order.value,
    after: { ...after, sentTotal: { net, lines } },
    text: "Se corrigió el descuento",
    isOk: true,
  });
};

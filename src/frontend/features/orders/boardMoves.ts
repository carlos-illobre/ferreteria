// CU-12 RF-CO-06: what moving a card on the board of Pedidos does to the order.
import type { BoardMoveResult } from "@modules/ui-kit/client/ui/index";
import { saveWithUndo } from "@modules/ui-kit/client/ui/Toast/saveWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { orderTotals } from "@shared/orders/orderTotals";
import type { Order } from "@shared/orders/types";
import { columnOf, type BoardCol } from "./boardItems";
import { moveSuggested } from "./boardSuggest";
import type { Orders } from "./createOrders";
import { replaceOrder } from "./ordersActions";
import { saveChange } from "./saveChange";

type Answer = BoardMoveResult | Promise<BoardMoveResult>;

// The board waits for the user's answer in a layer (BoardLayers).
const ask = (
  asked: Orders["board"]["sending"],
  order: Order,
  anchor: HTMLElement,
): Promise<BoardMoveResult> => new Promise((answer) => (asked.value = { order, anchor, answer }));

// «Borrador» → «Enviado», once the day it arrives is chosen (RF-CO-01); with «Deshacer».
export const markSent = (orders: Orders, draft: Order, expectedOn: string): void => {
  const { net, lines } = orderTotals(draft);
  const sentOn = orders.settings.today;
  saveWithUndo({
    save: (order: Order) => replaceOrder(orders, order),
    before: draft,
    after: { ...draft, status: "sent", sentOn, expectedOn, sentTotal: { net, lines } },
    text: `Pedido ${draft.id} marcado como enviado`,
    isOk: true,
  });
};

// → «Cancelado»: it goes first among the cancelled ones; «Deshacer» puts it back where it was.
const cancel = (orders: Orders, order: Order): BoardMoveResult => {
  const before = orders.orders.value;
  const cancelled: Order = { ...order, status: "cancelled", cancelledOn: orders.settings.today };
  void saveChange(order, cancelled);
  orders.orders.value = [cancelled, ...before.filter((each) => each.id !== order.id)];
  showToast({
    text: `Se canceló el pedido ${order.id}`,
    onUndo: () => {
      void saveChange(cancelled, order);
      orders.orders.value = before;
    },
  });
  return true;
};

interface Move {
  order: Order;
  to: BoardCol;
  anchor: HTMLElement;
}

const moveOrder = (orders: Orders, { order, to, anchor }: Move): Answer => {
  if (to === "cancelled") return cancel(orders, order);
  // RF-CO-02: what arrives comes in with the photo of the delivery note, in Recepción, never by hand.
  if (to === "partial" || to === "received") return ask(orders.board.receiving, order, anchor);
  if (to === "sent") return ask(orders.board.sending, order, anchor);
  return false;
};

// The rules for each move of the board.
export const boardMove =
  (orders: Orders) =>
  (id: string, to: BoardCol, anchor: HTMLElement): Answer => {
    const item = orders.board.items.value.find((each) => each.id === id);
    if (!item || item.kind === "sug") return item ? moveSuggested(orders, item.group) : false;
    if (columnOf(item) === to) return false;
    return moveOrder(orders, { order: item.row.order, to, anchor });
  };

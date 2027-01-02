// CU-12
// Each change of state offers «Deshacer», which puts the order back as it was.
import { saveWithUndo } from "@modules/ui-kit/client/ui/Toast/saveWithUndo";
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { orderTotals } from "@shared/orders/orderTotals";
import type { Order } from "@shared/orders/types";
import type { ShownOrder } from "./createOrder";
import { keepOrder } from "./keepOrder";
import { changesSent, sendDraft } from "./saveChange";

export interface StatusActions {
  // RF-CO-01: an internal record; the supplier gets it as always.
  markSent: () => void;
  // RF-CO-06: it is no longer awaited.
  cancel: () => void;
}

const sentOf = (draft: Order, today: string): Order => {
  const { net, lines } = orderTotals(draft);
  return { ...draft, status: "sent", sentOn: today, sentTotal: { net, lines } };
};

const sentText = "Pedido marcado como enviado";

// The screen says it was sent once the server has it; what was changed right before (a discount) arrives first.
const send = async (store: ShownOrder, draft: Order, sent: () => Promise<void>): Promise<boolean> => {
  await changesSent();
  const isSent = await sent().then(
    () => true,
    () => false,
  );
  if (isSent) store.order.value = sentOf(draft, store.settings.today);
  return isSent;
};

// RF-GE-02: if it could not be sent, it stays a draft and the notice offers «Reintentar».
const markSent = async (store: ShownOrder): Promise<void> => {
  // RF-CO-05: what is not understood would not go with it.
  if (store.isSending.value || store.unread.value.size) return;
  const draft = store.order.value;
  store.isSending.value = true;
  const sent = sameKey((key) => sendDraft(draft, key));
  const isSent = await send(store, draft, sent);
  store.isSending.value = false;
  if (isSent) showToast({ text: sentText, isOk: true, onUndo: () => keepOrder(store, draft) });
  else
    showFailure({
      text: "No se pudo marcar como enviado",
      retriedText: sentText,
      isClosable: true,
      onRetry: () => send(store, draft, sent),
    });
};

export const statusActions = (store: ShownOrder): StatusActions => ({
  markSent: () => void markSent(store),
  cancel: () => {
    const before = store.order.value;
    const after: Order = { ...before, status: "cancelled", cancelledOn: store.settings.today };
    saveWithUndo({
      save: (order: Order) => keepOrder(store, order),
      before,
      after,
      text: "Se canceló el pedido",
    });
  },
});

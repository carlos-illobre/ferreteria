// CU-12
// One at a time, in the order they were made: two quick taps never reach the server the other way round. What
// fails stays on screen, with «Reintentar» (RF-GE-02).
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import type { Order } from "@shared/orders/types";
import { saveDraft, saveSent, saveStatus } from "./api";

// ADR-0028: a change already on screen goes to the server as what the user did: a draft's content, sending it,
// or another state (cancelled, and each «Deshacer»).
const intentOf = (before: Order, after: Order): Promise<Order> => {
  if (before.status === after.status) return saveDraft(after);
  if (before.status === "draft" && after.status === "sent") return saveSent(after.id, after.expectedOn);
  return saveStatus(after.id, before.status, after.status);
};

const texts = { text: "No se pudo guardar el pedido", retriedText: "Se guardó el pedido" };
let queue: Promise<void> = Promise.resolve();

export const saveChange = (before: Order, after: Order): Promise<void> =>
  (queue = queue.then(() => saveOrRetry(() => intentOf(before, after), texts)));

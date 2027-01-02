// CU-12
// One at a time, in the order they were made: two quick taps never reach the server the other way round. What
// fails stays on screen, with «Reintentar» (RF-GE-02).
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import type { Order } from "@shared/orders/types";
import { saveDiscounts, saveDraft, saveSent, saveStatus } from "./api";
import { orderSaveTexts } from "./orderSaveTexts";

// The orders whose last change the server does not have, by their id: each save is of the whole order, so the last one
// is enough.
const unsaved = new Map<string, Order>();

// Nothing, if a later save already took it.
const saveUnsaved = async (id: string): Promise<void> => {
  const draft = unsaved.get(id);
  if (!draft) return;
  await (draft.status === "draft" ? saveDraft : saveDiscounts)(draft);
  if (unsaved.get(id) === draft) unsaved.delete(id);
};

// RF-CO-01, RF-CO-05: an order is never sent without its last change: if that cannot be saved, neither is it sent.
export const sendDraft = async ({ id, expectedOn }: Order, key: string): Promise<void> => {
  await saveUnsaved(id);
  await saveSent(id, expectedOn, key);
};

// ADR-0028: a change already on screen goes to the server as what the user did: a draft's content, the discounts of one already sent, sending it,
// or another state (cancelled, and each «Deshacer»).
const sendChange = async (before: Order, after: Order, key: string): Promise<void> => {
  if (before.status === after.status) await saveUnsaved(after.id);
  else if (before.status === "draft" && after.status === "sent") await sendDraft(after, key);
  else await saveStatus({ orderId: after.id, from: before.status, to: after.status }, key);
};

let queue: Promise<void> = Promise.resolve();

// The changes made so far were sent.
export const changesSent = (): Promise<void> => queue;

// It counts as being saved while it waits its turn too (S11 S-2).
export const saveChange = (before: Order, after: Order): Promise<void> => {
  const turn = queue.then(() => {
    if (before.status === after.status) unsaved.set(after.id, after);
  });
  queue = saveOrRetry((key) => turn.then(() => sendChange(before, after, key)), orderSaveTexts);
  return queue;
};

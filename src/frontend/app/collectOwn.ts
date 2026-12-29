// S11 NEW-7: what this tab has not saved, for the window at «Salir» of any tab; first it does what the person said of one of
// its things, or sends what waits. Not the sample phone of the computer's Ingreso, the app in a frame.
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { isTopPage } from "@lib/frame/isTopPage";
import { dropOne, retriesEnded, retryOne, unsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { sendWaiting } from "@modules/ui-kit/client/ui/Toast/sendWaiting";
import type { UnsavedAct, UnsavedItem } from "./leaving";
import { thisTab, within } from "./turns";

// The answer to what the person said of one of them does not wait for the others.
// What one of them left waiting for its «Deshacer» (a sale once its prices were checked) goes too (S11 S-1).
const allSent = async (): Promise<void> => {
  await Promise.all([sendWaiting(), retriesEnded()]);
  if (waitingSends.size > 0) await sendWaiting();
};
const endOf = async (act?: UnsavedAct): Promise<unknown> => {
  if (!act) return allSent();
  if (act.tab === thisTab) return act.isRetry ? retryOne(act.id) : dropOne(act.id);
};
export const collectOwn = async (act?: UnsavedAct): Promise<UnsavedItem[]> => {
  if (!isTopPage()) return [];
  await within(endOf(act));
  return unsaved().map((item) => ({ ...item, tab: thisTab }));
};

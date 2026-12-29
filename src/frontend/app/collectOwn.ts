// S11 NEW-7: what this tab has not saved, for the window at «Salir» of any tab; first it does what the person said of one of
// its things, or sends what waits. Not the sample phone of the computer's Ingreso, the app in a frame.
import { isTopPage } from "@lib/frame/isTopPage";
import { dropOne, retriesEnded, retryOne, unsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { sendWaiting } from "@modules/ui-kit/client/ui/Toast/sendWaiting";
import type { UnsavedAct, UnsavedItem } from "./leaving";
import { thisTab, within } from "./turns";

// The answer to what the person said of one of them does not wait for the others.
const endOf = async (act?: UnsavedAct): Promise<unknown> => {
  if (!act) return Promise.all([sendWaiting(), retriesEnded()]);
  if (act.tab === thisTab) return act.isRetry ? retryOne(act.id) : dropOne(act.id);
};
export const collectOwn = async (act?: UnsavedAct): Promise<UnsavedItem[]> => {
  if (!isTopPage()) return [];
  await within(endOf(act));
  return unsaved().map((item) => ({ ...item, tab: thisTab }));
};

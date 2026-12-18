// CU-17
// RF-EM-02: what was reported in this visit goes on top, newest first; one sent while Sugerencias is
// open (from the header's button) shows at once, opened. Returns the stop.
import { effect } from "@preact/signals";
import { sentReports } from "@domain/ReportShot/sentReports";
import type { Feedback } from "./createFeedback";

export const followSent = (store: Feedback): (() => void) => {
  let isLive = false;
  return effect(() => {
    const known = new Set(store.items.peek().map(({ id }) => id));
    const added = sentReports.value.filter(({ id }) => !known.has(id));
    if (added.length) store.items.value = [...added, ...store.items.peek()];
    if (isLive && added[0]) {
      store.state.value = "open";
      store.openId.value = added[0].id;
    }
    isLive = true;
  });
};

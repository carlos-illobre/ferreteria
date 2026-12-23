// A screen's list with its detail open (ui-kit/client/store, ADR-0008).
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";

export interface Selection<T> {
  // The one in the side card (computer) or in its page (phone).
  openId: Signal<string | null>;
  pageId: Signal<string | null>;
  // The open one if it is in the list; else the first of the list (null: the list is empty).
  opened: ReadonlySignal<T | null>;
}

// A list with a detail: the side card on the computer, a page on the phone. `openId` is the first one
// open, or a signal the screen keeps (catalog keeps it while the app is open).
export const createSelection = <T extends { id: string }>(
  shown: ReadonlySignal<readonly T[]>,
  openId: Signal<string | null> | string | null,
): Selection<T> => {
  const open = typeof openId === "object" && openId !== null ? openId : signal(openId);
  return {
    openId: open,
    pageId: signal(null),
    opened: computed(() => shown.value.find(({ id }) => id === open.value) ?? shown.value[0] ?? null),
  };
};

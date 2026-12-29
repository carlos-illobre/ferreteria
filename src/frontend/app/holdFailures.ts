// S11 NEW-7: a save that failed and waits for «Reintentar» is not on the server either: while this tab has one, the others
// ask it before the person leaves.
import { computed, effect } from "@preact/signals";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { holdWhile } from "./turns";

const hasFailed = computed(() => toastList.value.some(({ failure }) => failure));

// Returns how to stop.
export const holdFailures = (): (() => void) =>
  effect(() => {
    if (!hasFailed.value) return;
    const free = new AbortController();
    holdWhile(new Promise((resolve) => free.signal.addEventListener("abort", resolve)));
    return () => free.abort();
  });

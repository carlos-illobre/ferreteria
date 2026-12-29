// RF-GE-05 (S11 S-1, S-2): something is being saved from now until `ended`, and its notice, if it failed, is up by then: whoever
// leaves waits for it. The host hears of it at once, so no other tab of the browser leaves without it either.
import { toastSettings } from "./toastSettings";
import { sendingNow, type SendingNow } from "./waitingSends";

export const countSaving = async <T>(
  what: Pick<SendingNow, "text" | "kind"> & { id?: string | undefined },
  ended: Promise<T>,
): Promise<T> => {
  const { id = crypto.randomUUID(), text, kind } = what;
  const free = new AbortController();
  const settled = new Promise<void>((resolve) => free.signal.addEventListener("abort", () => resolve()));
  const saving = { id, text, kind, settled };
  sendingNow.add(saving);
  toastSettings.holdWhile(settled);
  try {
    return await ended;
  } finally {
    sendingNow.delete(saving);
    free.abort();
  }
};

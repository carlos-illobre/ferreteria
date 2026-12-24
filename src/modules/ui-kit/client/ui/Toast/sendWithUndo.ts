// ADR-0027 §3–4, RF-GE-05, RNF-08: an operation that creates records, shown at once and sent 5 s later.
import { saveOrRetry } from "./saveOrRetry";
import { showToast } from "./showToast";
import { toastSettings } from "./toastSettings";
import type { ToastItem } from "./toastList";
import { waitingSends } from "./waitingSends";

// As long as the toast offers «Deshacer» (showToast).
const UNDO_MS = 5000;

export interface SendWithUndo {
  // The toast, without its «Deshacer» (sendWithUndo adds it).
  toast: Omit<ToastItem, "id" | "onUndo" | "failure">;
  // Sends the operation with its Idempotency-Key; «Reintentar» sends it again with the same key.
  send: (key: string) => Promise<unknown>;
  // Puts the screen back as it was: «Deshacer» discards the operation before it is sent.
  undo: () => void;
  // What the notice says if it could not be sent («No se pudo guardar el cobro de $ X»), and once it is.
  failedText: string;
  savedText: string;
}

// RF-GE-05: if it fails, it stays in memory, in a notice that does not close by itself, until «Reintentar».
// «Reintentar» sends it with the same key.
// RF-US-29: not confirming who acts puts the screen back, as «Deshacer» would.
const sendNow = ({ send, undo, failedText, savedText }: SendWithUndo, place: string): Promise<void> => {
  const key = crypto.randomUUID();
  return saveOrRetry(() => send(key), { text: failedText, retriedText: savedText, revert: undo, place });
};

// The screen already shows the result; the request waits for «Deshacer» and goes out after 5 s, or at once
// from waitingSends (the page is hidden, the person leaves), or never (another account came in).
export const sendWithUndo = (operation: SendWithUndo): void => {
  const forget = (): void => {
    waitingSends.delete(waiting);
    clearTimeout(timer);
  };
  const drop = (): void => {
    forget();
    hide();
  };
  const send = (): Promise<void> => {
    drop();
    return sendNow(operation, waiting.place);
  };
  const waiting = { send, drop, place: toastSettings.placeOf() };
  const hide = showToast({
    ...operation.toast,
    onUndo: () => {
      forget();
      operation.undo();
    },
  });
  const timer = setTimeout(() => void send(), UNDO_MS);
  waitingSends.add(waiting);
};

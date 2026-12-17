// ADR-0027 §3–4, RF-GE-05, RNF-08: an operation that creates records, shown at once and sent 5 s later.
import { showFailure } from "./showFailure";
import { showToast } from "./showToast";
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

const isSent = (send: () => Promise<unknown>): Promise<boolean> =>
  send().then(
    () => true,
    () => false,
  );

// RF-GE-05: if it fails, it stays in memory, in a notice that does not close by itself, until «Reintentar».
const sendNow = async ({ send, failedText, savedText }: SendWithUndo): Promise<void> => {
  const key = crypto.randomUUID();
  const once = (): Promise<unknown> => send(key);
  if (await isSent(once)) return;
  showFailure({ text: failedText, retriedText: savedText, onRetry: () => isSent(once) });
};

// The screen already shows the result; the request waits for «Deshacer» and goes out after 5 s, or at once
// from waitingSends (the page is hidden).
export const sendWithUndo = (operation: SendWithUndo): void => {
  const drop = (): void => {
    waitingSends.delete(go);
    clearTimeout(timer);
  };
  const go = (): void => {
    drop();
    hide();
    void sendNow(operation);
  };
  const hide = showToast({
    ...operation.toast,
    onUndo: () => {
      drop();
      operation.undo();
    },
  });
  const timer = setTimeout(go, UNDO_MS);
  waitingSends.add(go);
};

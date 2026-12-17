// ADR-0027 §3, RF-GE-05: an operation that creates records, sent 5 s after the screen shows it, unless «Deshacer»
// drops it first; if the page is hidden it goes at once (waitingSends). Like lib/ui sendWithUndo, for a dialog
// that shows its own toast with «Deshacer» (domain/WriteOff).
import { saveOrRetry, type SaveOrRetryTexts } from "@lib/ui/Toast/saveOrRetry";
import { waitingSends } from "@lib/ui/Toast/waitingSends";

// As long as the toast offers «Deshacer» (showToast).
const UNDO_MS = 5000;

// Returns what drops it. «Reintentar» sends it again with the same Idempotency-Key.
export const sendLater = (send: (key: string) => Promise<unknown>, texts: SaveOrRetryTexts): (() => void) => {
  const key = crypto.randomUUID();
  const drop = (): void => {
    waitingSends.delete(go);
    clearTimeout(timer);
  };
  function go(): void {
    drop();
    void saveOrRetry(() => send(key), texts);
  }
  const timer = setTimeout(go, UNDO_MS);
  waitingSends.add(go);
  return drop;
};

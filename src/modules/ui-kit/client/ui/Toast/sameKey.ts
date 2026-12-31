// RF-GE-02 RF-GE-05 ADR-0028 §6: an action tried again never happens twice: every try carries the same Idempotency-Key while
// nobody knows whether one arrived. Once the server answered that it was not done, the next try is another one, with a key
// of its own: a refusal is kept under its key too, and would be answered for ever. A server that broke, or that
// refused before looking at the key, says only that this try did nothing: after one that nobody knows of, the key stays, or that one could be done again.
import { toastSettings } from "./toastSettings";

export const sameKey = <T>(send: (key: string) => Promise<T>): (() => Promise<T>) => {
  let key = crypto.randomUUID();
  let isUnsure = false;
  const settle = (reach: ReturnType<typeof toastSettings.reachOf>): void => {
    if (reach === "unknown") isUnsure = true;
    if (reach !== "refused" && (reach !== "failed" || isUnsure)) return;
    key = crypto.randomUUID();
    isUnsure = false;
  };
  return async () => {
    try {
      return await send(key);
    } catch (error) {
      settle(toastSettings.reachOf(error));
      throw error;
    }
  };
};

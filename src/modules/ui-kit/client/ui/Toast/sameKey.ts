// RF-GE-02 RF-GE-05 ADR-0028 §6: an action tried again never happens twice: every try carries the same Idempotency-Key while
// nobody knows whether one arrived. Once the server answered that it was not done, the next try is another one, with a key
// of its own: a refusal is kept under its key too, and would be answered for ever.
import { toastSettings } from "./toastSettings";

export const sameKey = <T>(send: (key: string) => Promise<T>): (() => Promise<T>) => {
  let key = crypto.randomUUID();
  return async () => {
    try {
      return await send(key);
    } catch (error) {
      if (toastSettings.reachOf(error) === "refused") key = crypto.randomUUID();
      throw error;
    }
  };
};

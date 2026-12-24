// A screen's store read from its context (ui-kit/client/store, ADR-0008).
import type { Context } from "preact";
import { useContext } from "preact/hooks";

// A screen's store, read by any piece inside its Provider. Throws outside one: a piece used where its
// screen did not provide the store is a bug to see at once, not an undefined later.
export const useStore = <T>(context: Context<T | null>): T => {
  const store = useContext(context);
  if (store === null) throw new Error("useStore: no Provider above this component");
  return store;
};

import type { Context } from "preact";
import { useContext } from "preact/hooks";

// A screen's store, read by any piece inside its Provider. Throws outside one: a piece used where its
// screen did not provide the store is a bug to see at once, not an undefined later.
// Replaces the 18 `useX = (): XStore => useContext(XContext) as XStore` of features/*/useX.ts.
export const useStore = <T>(context: Context<T | null>): T => {
  const store = useContext(context);
  if (store === null) throw new Error("useStore: no Provider above this component");
  return store;
};

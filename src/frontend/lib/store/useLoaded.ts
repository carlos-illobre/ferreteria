import { useEffect, useLayoutEffect, useState, type Inputs } from "preact/hooks";
import { loadFailure } from "./loadFailure";

export interface LoadedOptions {
  // Asks for the data before the first paint (useLayoutEffect): the mock answers at once and the screen
  // shows up already filled. Without it, after the first paint (useEffect).
  isBeforePaint?: boolean;
}

// What a screen loads from its api.ts (and builds its store from): undefined until it arrives, so a load
// may answer null for «no such customer/product» (CustomerScreen, ProductScreen). Loads again when `deps`
// change, keeping the old one until then; an answer that comes after a newer request is ignored.
// A load that fails goes to loadFailure with its retry (ADR-0028 §7), and the screen keeps waiting for it.
// `isBeforePaint` must not change between renders (it picks the hook).
// Replaces the useState + useEffect/useLayoutEffect + `void getX().then(...)` of the 17 features/*/
// *Screen.tsx (isBeforePaint: count, customers ×2, expenses, price-history, reports, sales) and the
// useAccountState/useProductState of CustomerScreen and ProductScreen.
export const useLoaded = <T>(
  load: () => Promise<T>,
  deps: Inputs = [],
  options: LoadedOptions = {},
): T | undefined => {
  const [loaded, setLoaded] = useState<T | undefined>(undefined);
  const useWhen = options.isBeforePaint ? useLayoutEffect : useEffect;
  useWhen(() => {
    let isCurrent = true;
    const attempt = (): Promise<boolean> =>
      load().then(
        (value) => {
          if (isCurrent) setLoaded(() => value);
          return true;
        },
        (error: unknown) => {
          if (isCurrent) loadFailure.value = { error, retry: attempt };
          return false;
        },
      );
    void attempt();
    return () => {
      isCurrent = false;
    };
  }, deps);
  return loaded;
};

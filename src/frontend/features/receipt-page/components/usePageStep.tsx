// One thing the page does when it is asked, and how it went: what came of it, or what to say.
import { useState } from "preact/hooks";
import { pageFailure, type PageStep } from "../pageFailure";

export interface PageStepState<T> {
  result: T | undefined;
  failure: string | null;
  isBusy: boolean;
  run: () => void;
}

export const usePageStep = <T,>(step: PageStep, action: () => Promise<T>): PageStepState<T> => {
  const [state, setState] = useState<Omit<PageStepState<T>, "run">>({
    ...{ result: undefined, failure: null, isBusy: false },
  });
  const run = (): void => {
    setState({ result: undefined, failure: null, isBusy: true });
    action().then(
      (result) => setState({ result, failure: null, isBusy: false }),
      (error: unknown) => setState({ result: undefined, failure: pageFailure(error, step), isBusy: false }),
    );
  };
  return { ...state, run };
};

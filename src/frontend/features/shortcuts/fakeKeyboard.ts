// Tests only (CU-24): the keys pressed while an action waits, without a page: it takes the place of the shortcuts
// module's captureKey, which has its own tests.
import { whyNotAllowed } from "@modules/shortcuts/shared/allowed";
import type { captureKey } from "@modules/shortcuts/client/captureKey";

type CaptureKey = typeof captureKey;

let waiting: Parameters<CaptureKey> | null = null;

const capture: CaptureKey = (...asked) => {
  waiting = asked;
  return () => {
    waiting = null;
  };
};

export const fakeKeyboard = {
  capture,
  // One key ends the wait, as in the module.
  press: (keys: string): void => {
    const onKey = waiting?.[0];
    waiting = null;
    onKey?.({ keys, why: whyNotAllowed(keys) });
  },
  // Whether the page gets it meanwhile.
  isForPage: (keys: string): boolean | undefined => waiting?.[1]?.(keys),
};

// CU-26: whether anything of what is counted is still on its way.
import { computed, type ReadonlySignal, signal } from "@preact/signals";

export interface OnTheirWay {
  isAny: ReadonlySignal<boolean>;
  counted: <T>(run: () => Promise<T>) => Promise<T>;
}

export const createOnTheirWay = (): OnTheirWay => {
  const count = signal(0);
  const counted: OnTheirWay["counted"] = async (run) => {
    count.value += 1;
    try {
      return await run();
    } finally {
      count.value -= 1;
    }
  };
  return { isAny: computed(() => count.value > 0), counted };
};

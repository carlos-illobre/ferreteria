// RF-GE-18: the onClick of what a double click or a double tap opens or closes.
import { useMemo, useRef } from "preact/hooks";
import { createDoubleTap } from "./createDoubleTap";

export const useDoubleTap = (onDouble: () => void): ((event: MouseEvent) => void) => {
  const latest = useRef(onDouble);
  latest.current = onDouble;
  return useMemo(() => createDoubleTap(() => latest.current()), []);
};

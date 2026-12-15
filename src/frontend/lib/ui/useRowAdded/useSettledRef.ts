import type { RefObject } from "preact";
import { useEffect, useRef } from "preact/hooks";

// For the container of RowsSettled: false while its first rows mount, true from then on.
export const useSettledRef = (): RefObject<boolean> => {
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
  }, []);
  return settled;
};

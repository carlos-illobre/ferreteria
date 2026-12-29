// Where the keyboard's cursor stands in the calendar: on the chosen cell, or today's, or the first that can be chosen.
import type { RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";

const cells = '[data-mark="grid"]:not(:disabled)';
const best = [`${cells}[aria-pressed="true"]`, `${cells}[data-today]`, cells];

export interface CalendarFocus {
  ref: RefObject<HTMLDivElement | null>;
  // The next page takes the cursor, if it is in the calendar: what had it goes away.
  follow: () => void;
}

export const useCalendarFocus = (hasFocus: boolean, page: string): CalendarFocus => {
  const ref = useRef<HTMLDivElement>(null);
  const isFollowing = useRef(false);
  const enter = (): void => {
    const box = ref.current;
    const cell = best.map((one) => box?.querySelector<HTMLElement>(one)).find(Boolean);
    cell?.focus({ preventScroll: true });
  };
  // Before the first paint, so no key comes first.
  useLayoutEffect(() => {
    if (hasFocus) enter();
  }, [hasFocus]);
  useLayoutEffect(() => {
    if (isFollowing.current) enter();
    isFollowing.current = false;
  }, [page]);
  return {
    ref,
    follow: () => {
      isFollowing.current = ref.current?.contains(document.activeElement) ?? false;
    },
  };
};

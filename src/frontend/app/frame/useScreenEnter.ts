import { useRef } from "preact/hooks";
import { isViewTransitionUpdating } from "@lib/motion/isViewTransitionUpdating";

const lookOf = (shown: unknown, enter: string, isFirstToo: boolean): string =>
  isViewTransitionUpdating("nav") || (!shown && !isFirstToo) ? "" : enter;

// The class that plays a screen's own entrance, fixed per screen so it never replays. None when the
// navigation's View Transition brings the screen in, nor on the first screen if `isFirstToo` is off.
export const useScreenEnter = (screenId: string, enter: string, isFirstToo: boolean): string => {
  const shown = useRef<{ id: string; look: string } | null>(null);
  if (shown.current?.id !== screenId)
    shown.current = { id: screenId, look: lookOf(shown.current, enter, isFirstToo) };
  return shown.current.look;
};

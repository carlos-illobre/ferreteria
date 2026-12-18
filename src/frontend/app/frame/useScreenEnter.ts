// The class that plays a screen's own entrance, fixed per screen so it never replays; none on the first
// screen if `isFirstToo` is off.
import { useRef } from "preact/hooks";

export const useScreenEnter = (screenId: string, enter: string, isFirstToo: boolean): string => {
  const shown = useRef<{ id: string; look: string } | null>(null);
  if (shown.current?.id !== screenId)
    shown.current = { id: screenId, look: shown.current || isFirstToo ? enter : "" };
  return shown.current.look;
};

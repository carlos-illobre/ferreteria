import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { devChoice } from "../../dev/devChoice";
import { isMotionReduced } from "../../motion/isMotionReduced";
import { localValue } from "../../storage/localValue";
import { captureViewItems, playViewSwap, type ViewSpots } from "./viewSwap";

export type ViewChoice = "list" | "board";

export interface StoredView {
  view: ViewChoice;
  setView: (view: ViewChoice) => void;
}

// The board is the default (the owner's choice); the list, only once chosen.
const read = (key: string): ViewChoice => (localValue.read(key) === "list" ? "list" : "board");

// «Lista | Tablero» remembered per screen (key). `initial` wins over what was remembered, and in
// development so does ?view=list|board (the mockup's «Vista» of «Estados»). Changing it animates the
// items marked data-view-item in both views (list rows and board cards, the board marks its cards) and
// fades in the [data-view-pane].
export const useStoredView = (key: string, initial?: ViewChoice): StoredView => {
  const storageKey = `ui-view:${key}`;
  const [view, setState] = useState<ViewChoice>(
    () => initial ?? devChoice<ViewChoice>("view", ["list", "board"]) ?? read(storageKey),
  );
  const before = useRef<ViewSpots | null>(null);
  useLayoutEffect(() => {
    const spots = before.current;
    before.current = null;
    if (spots) playViewSwap(spots, view === "board");
  }, [view]);
  const setView = (next: ViewChoice): void => {
    localValue.write(storageKey, next);
    if (next === view) return;
    before.current = isMotionReduced() ? null : captureViewItems();
    setState(next);
  };
  return { view, setView };
};

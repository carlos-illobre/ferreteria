import { useEffect, useState } from "preact/hooks";
import { isViewTransitionUpdating } from "./isViewTransitionUpdating";

export interface EntryMarks {
  // Mounted inside a transition of the type: the transition brought it in, so it skips its own entrance.
  "data-added": true | undefined;
  // Until the next frame, when the transition already captured it: to paint it under what moves.
  "data-entering": true | undefined;
}

// Data attributes for CSS on an element that may come in by a View Transition of this type.
export const useEntryMarks = (type: string): EntryMarks => {
  const [isAdded] = useState(() => isViewTransitionUpdating(type));
  const [isEntering, setIsEntering] = useState(isAdded);
  useEffect(() => setIsEntering(false), []);
  return { "data-added": isAdded || undefined, "data-entering": isEntering || undefined };
};

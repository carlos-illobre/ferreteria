import { useState } from "preact/hooks";
import { isViewTransitionUpdating } from "./isViewTransitionUpdating";

// True when the component mounted inside a View Transition's update (of the given type, if any): the
// transition brings it in, so it skips its own entrance. Fixed for its life: it never replays it.
export const useEntersByTransition = (type?: string): boolean =>
  useState(() => isViewTransitionUpdating(type))[0];

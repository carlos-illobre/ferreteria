import { viewTransitionState } from "./viewTransitionState";

// True while a View Transition's update renders (of the given type, if any): what mounts now is shown by
// the transition, so it skips its own entrance, and what unmounts skips its way out.
export const isViewTransitionUpdating = (type?: string): boolean => {
  const { updating } = viewTransitionState;
  return updating !== null && (type === undefined || updating.has(type));
};

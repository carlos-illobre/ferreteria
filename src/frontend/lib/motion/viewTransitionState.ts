// Shared by viewTransition (writes) and isViewTransitionUpdating (reads).
export const viewTransitionState: { updating: Set<string> | null } = {
  // The types of the transition whose update is rendering now; null when none is.
  updating: null,
};

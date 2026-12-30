// RF-GE-18: the whole page in the browser's full screen, not one box of it: what opens over it (a notice, the sign-in) is still seen. Where
// there is none (iPhone), or it is refused, nothing happens: what asked for it covers the window anyway.

// onLeft: the person left it, with Esc or the phone's back. Returns how to leave it.
export const fillScreen = (onLeft: () => void): (() => void) => {
  const root: Partial<Pick<HTMLElement, "requestFullscreen">> = document.documentElement;
  if (!root.requestFullscreen) return () => undefined;
  let isFull = false;
  // Until its own is there, a change is of the one before, still leaving.
  const onChange = (): void => {
    if (isFull && !document.fullscreenElement) onLeft();
  };
  document.addEventListener("fullscreenchange", onChange);
  const asked = root.requestFullscreen({ navigationUI: "hide" }).then(
    () => (isFull = true),
    () => false,
  );
  return () => {
    document.removeEventListener("fullscreenchange", onChange);
    // Also when it was left before it was there. Already left, there is nothing to leave.
    void asked.then((isIn) => (isIn ? document.exitFullscreen() : undefined)).catch(() => undefined);
  };
};

// RF-VE-19 RNF-14: when whoever is listening has to stop at once: the page is hidden or left, or a window opens over the button (the camera
// that scans is one). Leaving the screen takes the button away, which stops it too.
const windows = '[role="dialog"], [aria-modal="true"]';

// One that is closing is inert while it goes.
const isCovered = (button: Element): boolean => {
  const top = [...document.querySelectorAll(windows)].findLast((one) => !one.closest("[inert]"));
  return Boolean(top && !top.contains(button));
};

// Returns how to stop watching.
export const onLeftAlone = (button: Element, stop: () => void): (() => void) => {
  const watching = new AbortController();
  const { signal } = watching;
  document.addEventListener("visibilitychange", () => document.hidden && stop(), { signal });
  addEventListener("pagehide", stop, { signal });
  const opened = new MutationObserver(() => isCovered(button) && stop());
  // Windows are drawn at the end of the page.
  opened.observe(document.body, { childList: true });
  return () => {
    watching.abort();
    opened.disconnect();
  };
};

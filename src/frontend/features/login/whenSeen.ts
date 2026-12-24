// RF-US-02 (ADR-0031 §4): a page the browser opens ahead of the person (prerendered, or in a tab behind) does nothing with
// the computer's code until they see it. Returns what stops waiting.
export const whenSeen = (page: Document, run: () => void): (() => void) => {
  if (page.visibilityState === "visible") {
    run();
    return () => undefined;
  }
  const seen = (): void => {
    if (page.visibilityState !== "visible") return;
    page.removeEventListener("visibilitychange", seen);
    run();
  };
  page.addEventListener("visibilitychange", seen);
  return () => page.removeEventListener("visibilitychange", seen);
};

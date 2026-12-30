// Whether a box that scrolls shows its end: told by the browser when it changes, without listening to the scrolling.
const FAR = 1_000_000;
// The end counts as seen a little before the last pixel.
const NEAR = 4;

// The last thing drawn in it; what is over it (its own «more below») is no content.
const lastOf = (box: HTMLElement): HTMLElement | undefined =>
  ([...box.children] as HTMLElement[]).findLast(
    (one) => one.offsetHeight > 0 && !("moreBelow" in one.dataset),
  );

// Answers how to stop.
export const watchEnd = (box: HTMLElement, onChange: (hasMore: boolean) => void): (() => void) => {
  let last: HTMLElement | undefined;
  // Seen whole, however tall it is: only what is below the box counts as out of it.
  const seen = new IntersectionObserver(
    // One without a size of its own (display: contents) scrolls nothing.
    (entries) => onChange(box.clientHeight > 0 && entries.slice(-1).some((one) => one.intersectionRatio < 1)),
    {
      root: box,
      rootMargin: `${FAR}px ${FAR}px ${NEAR}px ${FAR}px`,
      threshold: 1,
    },
  );
  const follow = (): void => {
    const now = lastOf(box);
    if (now === last) return;
    if (last) seen.unobserve(last);
    last = now;
    if (now) seen.observe(now);
    else onChange(false);
  };
  const changes = new MutationObserver(follow);
  changes.observe(box, { childList: true });
  follow();
  return () => {
    seen.disconnect();
    changes.disconnect();
  };
};

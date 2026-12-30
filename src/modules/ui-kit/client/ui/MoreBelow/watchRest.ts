// Tells when what a box shows may have changed and is at rest: it stopped scrolling, something in it changed its size,
// or finished coming in. Also as soon as it gets to its end or leaves it, still scrolling.
const NEAR = 4;

const isAtEnd = (box: HTMLElement): boolean => box.scrollHeight - box.scrollTop - box.clientHeight < NEAR;

// Answers how to stop.
export const watchRest = (box: HTMLElement, onRest: () => void): (() => void) => {
  const sizes = new ResizeObserver(onRest);
  const follow = (): void => {
    sizes.disconnect();
    for (const one of [box, ...box.children]) sizes.observe(one);
  };
  const changes = new MutationObserver(follow);
  changes.observe(box, { childList: true });
  follow();
  let wasAtEnd = isAtEnd(box);
  const onScroll = (): void => {
    if (isAtEnd(box) === wasAtEnd) return;
    wasAtEnd = !wasAtEnd;
    onRest();
  };
  box.addEventListener("scroll", onScroll, { passive: true });
  box.addEventListener("scrollend", onRest);
  box.addEventListener("animationend", onRest);
  return () => {
    sizes.disconnect();
    changes.disconnect();
    box.removeEventListener("scroll", onScroll);
    box.removeEventListener("scrollend", onRest);
    box.removeEventListener("animationend", onRest);
  };
};

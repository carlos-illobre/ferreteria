// RF-GE-18: the phone's back closes what covers the window instead of leaving the screen under it: it stands on an entry of the history of its
// own, at the same address.
const mark = "isOver";
const isOnMark = (): boolean => Boolean((history.state as Record<string, unknown> | null)?.[mark]);

const stand = (): void => history.pushState({ ...(history.state as object | null), [mark]: true }, "");

// onBack answers true when it stays open (it asks something first): the next back is its own too. Returns what to do when it closes: any other
// way than back, its entry goes too.
export const backCloses = (onBack: () => unknown): (() => void) => {
  stand();
  // On the mark still: it is the end of one before, that was leaving.
  const onPop = (): void => {
    if (!isOnMark() && onBack() === true) stand();
  };
  addEventListener("popstate", onPop);
  return () => {
    removeEventListener("popstate", onPop);
    // Closed because the screen itself was left, the entry is another's.
    if (isOnMark()) history.back();
  };
};

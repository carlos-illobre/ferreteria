// RF-GE-18: the phone's back closes what covers the window instead of leaving the screen under it: it stands on an entry of the history of its
// own, at the same address.
const mark = "isOver";
const isOnMark = (): boolean => Boolean((history.state as Record<string, unknown> | null)?.[mark]);

// Returns what to do when it closes: any other way than back, its entry goes too.
export const backCloses = (onBack: () => void): (() => void) => {
  history.pushState({ ...(history.state as object | null), [mark]: true }, "");
  // On the mark still: it is the end of one before, that was leaving.
  const onPop = (): void => {
    if (!isOnMark()) onBack();
  };
  addEventListener("popstate", onPop);
  return () => {
    removeEventListener("popstate", onPop);
    // Closed because the screen itself was left, the entry is another's.
    if (isOnMark()) history.back();
  };
};

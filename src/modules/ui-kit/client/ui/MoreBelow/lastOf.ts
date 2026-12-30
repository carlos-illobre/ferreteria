// The last thing drawn in a box; what is over it (its own «more below») is no content.
export const lastOf = (box: HTMLElement): HTMLElement | undefined =>
  ([...box.children] as HTMLElement[]).findLast(
    (one) => one.offsetHeight > 0 && !("moreBelow" in one.dataset),
  );

// RF-TE-05: whether something is seen where it is drawn. What a list has scrolled out of sight is not where it seems.

// A list between the thing and what is seen there: the point is outside the list, and the thing, cut by it.
const isCut = (element: Element, seen: Element): boolean => {
  const around = element.parentElement;
  if (!around || around === seen) return false;
  return /auto|scroll|hidden|clip/.test(getComputedStyle(around).overflowY) || isCut(around, seen);
};

export const isInSight = (element: Element): boolean => {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  const seen = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
  if (seen === null) return false;
  return element.contains(seen) || (seen.contains(element) && !isCut(element, seen));
};

// A change that shares what did not change (ADR-0051 §3, «Deshacer»): the same list when no item changed, so undo
// keeps one copy of each untouched part.
export const mapShared = <T>(items: T[], change: (item: T) => T): T[] => {
  const changed = items.map(change);
  return changed.every((item, at) => item === items[at]) ? items : changed;
};

// The items to keep, as the same list when all are kept (ADR-0051 §3, «Deshacer»).
export const keepShared = <T>(items: T[], keep: (item: T) => boolean): T[] => {
  const kept = items.filter(keep);
  return kept.length === items.length ? items : kept;
};

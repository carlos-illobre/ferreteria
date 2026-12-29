// RF-US-22: a section or a tab as a person sees it: itself if they may open it; with tabs, with the ones they may open,
// and none when they may open none. Whole when they may open them all: its count is still read on each render.
type Entry<T> = { tabs: Entry<T>[] } | ({ tabs?: never } & T);

const isSame = (some: unknown[], all: unknown[]): boolean =>
  some.length === all.length && some.every((one, at) => one === all[at]);

export const shownEntry = <T extends object, E extends Entry<T>>(
  entry: E,
  canOpen: (entry: T) => boolean,
): E | null => {
  if (!entry.tabs) return canOpen(entry as unknown as T) ? entry : null;
  const tabs = entry.tabs.map((tab) => shownEntry(tab, canOpen)).filter((tab) => tab !== null);
  if (isSame(tabs, entry.tabs)) return entry;
  return tabs.length ? { ...entry, tabs } : null;
};

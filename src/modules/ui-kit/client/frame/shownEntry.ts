// RF-US-22: a section as a person sees it: itself if they may open it; with tabs, with the ones they may open, and none
// when they may open none. Whole when they may open them all: its count is still read on each render.
import type { MenuSection } from "./types";

export const shownEntry = <T extends object>(
  section: MenuSection<T>,
  canOpen: (entry: T) => boolean,
): MenuSection<T> | null => {
  if (!section.tabs) return canOpen(section) ? section : null;
  const tabs = section.tabs.filter(canOpen);
  if (tabs.length === section.tabs.length) return section;
  return tabs.length ? { ...section, tabs } : null;
};

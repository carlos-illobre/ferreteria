// RF-US-22: the menu as a person sees it: only the screens they may open; a section with tabs, with the tabs they may
// open, and none when they may open none; one still not listed, never.
import type { MenuSection } from "./types";

const shownSection = <T extends object>(
  section: MenuSection<T>,
  canOpen: (entry: T) => boolean,
): MenuSection<T> | null => {
  if (!section.tabs) return canOpen(section) ? section : null;
  const tabs = section.tabs.filter((tab) => canOpen(tab));
  if (tabs.length === section.tabs.length) return section;
  return tabs.length ? { ...section, tabs } : null;
};

export const shownSections = <T extends object>(
  menu: MenuSection<T>[],
  canOpen: (entry: T) => boolean,
): MenuSection<T>[] =>
  menu
    .filter(({ isUnlisted }) => !isUnlisted)
    .map((section) => shownSection(section, canOpen))
    .filter((section): section is MenuSection<T> => section !== null);

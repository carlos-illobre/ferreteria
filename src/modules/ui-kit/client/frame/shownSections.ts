// RF-US-22: the menu as a person sees it: only what they may open; one still not listed, never.
import { shownEntry } from "./shownEntry";
import type { MenuSection } from "./types";

export const shownSections = <T extends object>(
  menu: MenuSection<T>[],
  canOpen: (entry: T) => boolean,
): MenuSection<T>[] =>
  menu
    .filter(({ isUnlisted }) => !isUnlisted)
    .map((section) => shownEntry<T, MenuSection<T>>(section, canOpen))
    .filter((section) => section !== null);

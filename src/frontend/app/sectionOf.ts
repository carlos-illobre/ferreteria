import { menu, type MenuSection } from "./menu";

// The menu section a screen belongs to: the section itself or the one that has it as a tab.
export const sectionOf = (screenId: string): MenuSection | undefined =>
  menu.find((section) => section.id === screenId || section.tabs?.some((tab) => tab.id === screenId));

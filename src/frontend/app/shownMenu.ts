// RF-US-22: the menu as the signed-in person sees it: only the screens they may open; a section with tabs, with the
// tabs they may open, and none when they may open none. Read while rendering, so it follows the permissions (RF-US-24).
import { canDo } from "@domain/Access/canDo";
import { menu, type MenuSection } from "./menu";

const shownSection = (section: MenuSection): MenuSection | null => {
  if (!section.tabs) return canDo(...section.permissions) ? section : null;
  const tabs = section.tabs.filter((tab) => canDo(...tab.permissions));
  if (tabs.length === section.tabs.length) return section;
  return tabs.length ? { ...section, tabs } : null;
};

export const shownMenu = (): MenuSection[] =>
  menu.map(shownSection).filter((section): section is MenuSection => section !== null);

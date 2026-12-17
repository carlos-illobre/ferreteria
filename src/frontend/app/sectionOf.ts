// The menu section a screen belongs to: the section itself, the one that has it as a tab, or its
// parent's (a product belongs to Productos).
import { menu, type MenuSection } from "./menu";
import { screens } from "./screens";

export const sectionOf = (screenId: string): MenuSection | undefined => {
  const id = screens.find((screen) => screen.id === screenId)?.parent ?? screenId;
  return menu.find((section) => section.id === id || section.tabs?.some((tab) => tab.id === id));
};

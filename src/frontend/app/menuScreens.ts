// The screens of a menu section, each with what opens it: its tabs, a tab's own tabs, or the section itself (RF-US-22).
import type { MenuSection, MenuTab } from "@modules/ui-kit/client/frame/types";
import type { MenuOpener } from "./menu";

export interface MenuScreen extends MenuOpener {
  id: string;
}

export const menuScreens = (entry: MenuSection<MenuOpener> | MenuTab<MenuOpener>): readonly MenuScreen[] =>
  entry.tabs ? entry.tabs.flatMap(menuScreens) : [{ id: entry.id, permissions: entry.permissions }];

// The screens of a menu section, each with what opens it: its tabs, or the section itself (RF-US-22).
import type { MenuSection } from "@modules/ui-kit/client/frame/types";
import type { MenuOpener } from "./menu";

export interface MenuScreen extends MenuOpener {
  id: string;
}

export const menuScreens = (section: MenuSection<MenuOpener>): readonly MenuScreen[] =>
  section.tabs ?? [{ id: section.id, permissions: section.permissions }];

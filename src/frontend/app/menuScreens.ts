// The screens of a menu section, each with what opens it: its tabs, or the section itself (RF-US-22).
import type { PermissionId } from "@modules/access/shared/types";
import type { MenuSection } from "./menu";

export interface MenuScreen {
  id: string;
  permissions: readonly PermissionId[];
}

export const menuScreens = (section: MenuSection): readonly MenuScreen[] =>
  section.tabs ?? [{ id: section.id, permissions: section.permissions }];

// The menu's entry of a screen id (a section without tabs, or a tab): where its permissions are (RF-US-22).
import { menu } from "./menu";
import { menuScreens, type MenuScreen } from "./menuScreens";

export const menuEntryOf = (screenId: string): MenuScreen | undefined =>
  menu.flatMap(menuScreens).find(({ id }) => id === screenId);

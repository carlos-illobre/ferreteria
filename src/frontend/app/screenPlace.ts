// S5 UI-1: where the person is, as the menu knows it: the screen of the address, or the list it was opened from (as
// ScreenLacking asks for its permission). What waits or failed there goes once they can no longer open it.
import { findScreen } from "./findScreen";

export const screenPlace = (path = location.pathname): string => {
  const { id = "", parent } = findScreen(path) ?? {};
  return parent ?? id;
};

// RF-US-22: whether the person may open a screen by its id: with what opens its entry of the menu, or the list's it is
// opened from (a product, a customer). One without an entry, anyone.
import { canOpen } from "./canOpen";
import { menuEntryOf } from "./menuEntryOf";
import { screens } from "./screens";

export const canOpenPlace = (id: string): boolean => {
  const parent = screens.find((screen) => screen.id === id)?.parent;
  const entry = menuEntryOf(parent ?? id);
  return !entry || canOpen(entry);
};

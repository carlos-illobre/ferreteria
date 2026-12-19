// RF-US-22 RF-US-23 RF-US-24: what the frame shows instead of a screen the person may not open (entryId: the screen,
// or the list it was opened from), once their permissions are known: at Vender, without any screen to open, the
// account without roles; anywhere else, «No tenés permiso para ver esta pantalla.». Who can give it comes later
// (grantAskOf, namedLacking).
import { canDo } from "@domain/Access/canDo";
import { myPermissions } from "@domain/Access/myPermissions";
import type { Lacking } from "./frame/frameAlerts";
import { homeScreen } from "./homeScreen";
import { menuEntryOf } from "./menuEntryOf";

const mayOpen = (entryId: string): boolean => {
  const entry = menuEntryOf(entryId);
  return !entry || canDo(...entry.permissions);
};

export const lackingOf = (entryId: string): Lacking | null => {
  if (!myPermissions.value || mayOpen(entryId)) return null;
  if (entryId === "sell" && !homeScreen()) return { kind: "noRoles", people: [] };
  return { kind: "screen", roles: null, people: [] };
};

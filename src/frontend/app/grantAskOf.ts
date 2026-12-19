// RF-US-28 RF-US-23: what to ask the server about who can help someone the frame stops (entryId: the screen, or the
// list it was opened from): for a screen, the first permission that opens it; for an account without roles, any role.
import type { GrantAsk } from "@shared/roles/types";
import type { Lacking } from "./frame/frameAlerts";
import { menuEntryOf } from "./menuEntryOf";

export const grantAskOf = (lacking: Lacking, entryId: string): GrantAsk => {
  const permission = lacking.kind === "screen" ? menuEntryOf(entryId)?.permissions[0] : undefined;
  return permission ? { permission } : {};
};

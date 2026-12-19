// RF-US-22 RF-US-23 RF-US-28: what the frame shows instead of a screen (entryId: the screen, or the list it was
// opened from): a notice set in development (devStates.ts) or what the permissions say, naming who can give the
// missing permission once the server says.
import { grantAskOf } from "../grantAskOf";
import { lackingOf } from "../lackingOf";
import { namedLacking } from "../namedLacking";
import { frameAlerts, type Lacking } from "./frameAlerts";
import { useGranters } from "./useGranters";

export const useLacking = (entryId: string): Lacking | null => {
  const shown = frameAlerts.lacking.value;
  const missing = shown ? null : lackingOf(entryId);
  const granters = useGranters(missing && grantAskOf(missing, entryId));
  return shown ?? (missing && namedLacking(missing, granters));
};

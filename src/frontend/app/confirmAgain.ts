// RF-US-29 (ADR-0047 §8): a change of power the server keeps until the person confirms who acts opens the
// confirmation over the screen, which stays as it is; once confirmed the same action goes again (lib/http), and
// cancelled it fails as any save. The action is also kept in this tab, because on the computer the page goes to
// Google and back (confirmReturn.ts).
import type { PendingAction } from "@lib/http/httpSettings";
import { sessionValue } from "@lib/storage/sessionValue";
import { frameAlerts } from "./frame/frameAlerts";

const KEY = "powerAction";

let answer: ((isConfirmed: boolean) => void) | null = null;

export const confirmAgain = (action: PendingAction): Promise<boolean> => {
  sessionValue.write(KEY, JSON.stringify(action));
  frameAlerts.powerConfirm.value = "ask";
  return new Promise((resolve) => {
    answer = resolve;
  });
};

// The confirmation's gate closes: the action waiting goes again, or not.
// Back from Google there is nobody waiting: the kept action goes again from the gate (confirmReturn.ts).
export const answerConfirm = (isConfirmed: boolean): void => {
  frameAlerts.powerConfirm.value = null;
  sessionValue.write(KEY, null);
  answer?.(isConfirmed);
  answer = null;
};

// The action kept before going to Google, once: null if there is none (or it is not one).
export const takePendingAction = (): PendingAction | null => {
  const kept = sessionValue.read(KEY);
  sessionValue.write(KEY, null);
  try {
    const action = JSON.parse(kept ?? "null") as PendingAction | null;
    return typeof action?.path === "string" ? action : null;
  } catch {
    return null;
  }
};

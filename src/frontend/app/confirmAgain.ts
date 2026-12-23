// RF-US-29 (ADR-0047 §8): a change of power the server keeps until the person confirms who acts opens the
// confirmation over the screen, which stays as it is; once confirmed the same action goes again (lib/http), and
// cancelled it fails as any save. The actions are also kept in this tab, because on the computer the page goes to
// Google and back (confirmReturn.ts): the one refused and those of its series after it, so none is lost.
import type { PendingAction } from "@lib/http/httpSettings";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { frameAlerts } from "./frame/frameAlerts";

const KEY = "powerAction";

// Who waits for the answer: a second action asked while the confirmation is open joins it, with one answer for all.
let waiting: ((isConfirmed: boolean) => void)[] = [];

const keep = (actions: PendingAction[] | null): void =>
  sessionValue.write(KEY, actions ? JSON.stringify(actions) : null);

const isAction = (value: unknown): value is PendingAction =>
  typeof (value as Partial<PendingAction> | null)?.path === "string";

// What is kept: [] if nothing is (or it is not a list of actions).
const kept = (): PendingAction[] => {
  try {
    const actions: unknown = JSON.parse(sessionValue.read(KEY) ?? "[]");
    return Array.isArray(actions) && actions.every(isAction) ? actions : [];
  } catch {
    return [];
  }
};

export const confirmAgain = (actions: PendingAction[]): Promise<boolean> => {
  keep([...(waiting.length ? kept() : []), ...actions]);
  frameAlerts.powerConfirm.value = "ask";
  return new Promise((resolve) => {
    waiting = [...waiting, resolve];
  });
};

// The confirmation's gate closes: the actions waiting go again, or not.
// Back from Google there is nobody waiting: the kept actions go again from the gate (confirmReturn.ts).
export const answerConfirm = (isConfirmed: boolean): void => {
  frameAlerts.powerConfirm.value = null;
  keep(null);
  const answered = waiting;
  waiting = [];
  for (const resolve of answered) resolve(isConfirmed);
};

// Whether anything waits for the confirmation in this tab.
export const hasPendingActions = (): boolean => kept().length > 0;

// The actions kept before going to Google, once, in the order they go.
export const takePendingActions = (): PendingAction[] => {
  const actions = kept();
  keep(null);
  return actions;
};

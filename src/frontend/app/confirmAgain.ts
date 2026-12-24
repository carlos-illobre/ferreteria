// RF-US-29 (ADR-0047 §8): a change of power the server keeps until the person confirms who acts opens the
// confirmation over the screen, which stays as it is; once confirmed the same action goes again (lib/http), and
// cancelled it fails as any save. The actions are also kept in this tab, because on the computer the page goes to
// Google and back (confirmReturn.ts): the one refused and those of its series after it, so none is lost; only for the
// person who asked (personValue, S6 UI-2).
import type { PendingAction } from "@lib/http/httpSettings";
import { personValue } from "@domain/KeptForPerson/personValue";
import { frameAlerts } from "./frame/frameAlerts";

const KEY = "powerAction";

// Who waits for the answer: a second action asked while the confirmation is open joins it, with one answer for all.
let waiting: ((isConfirmed: boolean) => void)[] = [];

const keep = (actions: PendingAction[] | null): void =>
  personValue.write(KEY, actions ? JSON.stringify(actions) : null);

const isAction = (value: unknown): value is PendingAction =>
  typeof (value as Partial<PendingAction> | null)?.path === "string";

// What is kept: [] if nothing is (or it is not a list of actions).
const kept = (): PendingAction[] => {
  try {
    const actions: unknown = JSON.parse(personValue.read(KEY) ?? "[]");
    return Array.isArray(actions) && actions.every(isAction) ? actions : [];
  } catch {
    return [];
  }
};

// One asked while the gate is already open (also back from Google, with nobody waiting yet) joins what it keeps and
// leaves the gate as it is («Entraste con otra cuenta» stays).
export const confirmAgain = (actions: PendingAction[]): Promise<boolean> => {
  const isOpen = waiting.length > 0 || frameAlerts.powerConfirm.value !== null;
  keep([...(isOpen ? kept() : []), ...actions]);
  frameAlerts.powerConfirm.value ??= "ask";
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

// Whether all that waits only prepared an action that is never kept (http.prepare): confirmed, nothing goes again.
// Nothing kept is no preparation.
export const isOnlyPreparing = (): boolean => {
  const actions = kept();
  return actions.length > 0 && actions.every(({ isPreparation }) => isPreparation === true);
};

// The actions kept before going to Google, once, in the order they go.
export const takePendingActions = (): PendingAction[] => {
  const actions = kept();
  keep(null);
  return actions;
};

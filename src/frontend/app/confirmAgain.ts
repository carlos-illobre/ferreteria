// RF-US-29 (ADR-0047 §8): a change of power the server keeps until the person confirms who acts opens the
// confirmation over the screen, which stays as it is, with what was typed; once confirmed the same action goes again
// (lib/http), and cancelled it fails as any save.
import { frameAlerts } from "./frame/frameAlerts";

// Who waits for the answer: a second action asked while the confirmation is open joins it, with one answer for all.
let waiting: ((isConfirmed: boolean) => void)[] = [];

// What the confirmation open is for, when it is one step only.
export const confirmStep: { value: string | undefined } = { value: undefined };

export const confirmAgain = (step?: string): Promise<boolean> => {
  // The one that joins is asked again after, if it needs one of its own.
  if (waiting.length === 0) confirmStep.value = step;
  frameAlerts.isConfirmAsked.value = true;
  return new Promise((resolve) => {
    waiting = [...waiting, resolve];
  });
};

// The confirmation's gate closes: the actions waiting go again, or not.
export const answerConfirm = (isConfirmed: boolean): void => {
  frameAlerts.isConfirmAsked.value = false;
  const answered = waiting;
  waiting = [];
  for (const resolve of answered) resolve(isConfirmed);
};

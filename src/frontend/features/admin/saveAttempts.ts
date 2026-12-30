// CU-02 RF-CF-02 RF-GE-02: what was sent to save and may still be tried again, from every visit to the screens: an old value
// never goes over a newer one.
import type { Admin } from "./createAdmin";
import { partsOf, type ChangePart, type ParamChanges } from "./paramChanges";

export interface Attempt {
  store: Admin;
  // What is left to save: a value leaves once it, or a newer one, is saved.
  changes: ParamChanges;
  isUndo: boolean;
  // «Descartar», or something newer, came after: the fields no longer say what was sent here, nor is it tried again.
  isOver: boolean;
  hideNotice: () => void;
}

// Oldest first.
const attempts: Attempt[] = [];

const remove = (attempt: Attempt): void => {
  const at = attempts.indexOf(attempt);
  if (at >= 0) attempts.splice(at, 1);
};

const giveUp = (attempt: Attempt): void => {
  attempt.isOver = true;
  remove(attempt);
  attempt.hideNotice();
};

export const startAttempt = (what: Pick<Attempt, "store" | "changes" | "isUndo">): Attempt => {
  const attempt: Attempt = { ...what, isOver: false, hideNotice: () => {} };
  attempts.push(attempt);
  return attempt;
};

const giveUpSaves = (isOld: (attempt: Attempt) => boolean): void =>
  attempts.filter((attempt) => !attempt.isUndo && isOld(attempt)).forEach(giveUp);

// «Descartar».
export const forgetSaves = (store: Admin): void => giveUpSaves((attempt) => attempt.store === store);

// Horario del local is a screen of its own; the rest, Parámetros.
const screensOf = (changes: ParamChanges): boolean[] => partsOf(changes).map((part) => part === "hours");

// A new «Guardar cambios» takes the place of the ones before, also from another visit to its screen.
export const replaceSaves = (store: Admin, changes: ParamChanges): void => {
  const screens = screensOf(changes);
  giveUpSaves(
    (attempt) =>
      attempt.store === store || screensOf(attempt.changes).some((screen) => screens.includes(screen)),
  );
};

const omit = <T extends object>(from: T, saved: object): T =>
  Object.fromEntries(Object.entries(from).filter(([id]) => !(id in saved))) as T;

const without: Record<ChangePart, (from: ParamChanges, saved: ParamChanges) => ParamChanges> = {
  values: (from, { values }) => ({
    ...from,
    values: omit(from.values, values),
    texts: omit(from.texts, values),
  }),
  hours: (from, { hours }) => ({
    ...from,
    hours: from.hours.filter(({ day }) => !hours.some((saved) => saved.day === day)),
  }),
  publicData: (from, { publicData }) => ({ ...from, publicData: omit(from.publicData, publicData) }),
};

// That part was saved: it is no longer left in its attempt, nor in the ones before it.
export const markSaved = (attempt: Attempt, part: ChangePart, saved: ParamChanges): void => {
  for (const older of attempts.slice(0, Math.max(0, attempts.indexOf(attempt)))) {
    older.changes = without[part](older.changes, saved);
    if (!partsOf(older.changes).length) giveUp(older);
  }
  attempt.changes = without[part](attempt.changes, saved);
  if (!partsOf(attempt.changes).length) remove(attempt);
};

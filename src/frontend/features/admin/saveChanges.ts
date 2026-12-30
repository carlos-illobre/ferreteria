// CU-02 RF-CF-02 RF-GE-02: «Guardar cambios», its «Deshacer» and, when something fails, the notice with «Reintentar», which
// sends again what was taken at the first try, never what was typed later.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Admin } from "./createAdmin";
import { beforeOf, changesOf, countOf, partsOf, type ChangePart, type ParamChanges } from "./paramChanges";
import { forgetSaves, replaceSaves, startAttempt, type Attempt } from "./saveAttempts";
import { sendLeft, sendPart } from "./sendChanges";
import { showHours, showPublic, showValues } from "./showInUse";

export interface SaveChanges {
  save: () => Promise<void>;
  // The changes were discarded: there is nothing left to try again.
  forget: () => void;
}

const partNames: Record<ChangePart, string> = {
  values: "los parámetros",
  hours: "el horario del local",
  publicData: "los datos públicos",
};

const namesOf = (parts: ChangePart[]): string => parts.map((part) => partNames[part]).join(" y ");

const failureText = (failed: ChangePart[], isAll: boolean): string =>
  isAll ? "No se pudieron guardar los cambios" : `Quedó sin guardar: ${namesOf(failed)}. Lo demás se guardó.`;

const showBefore = (store: Admin, { values, hours, publicData }: ParamChanges): void => {
  const inUse = [...store.savedHours.value];
  for (const { day, opening } of hours) inUse[day] = opening;
  showValues(store, { ...store.saved.value, ...values });
  showHours(store, inUse);
  showPublic(store, { ...store.savedPublic.value, ...publicData });
  store.idleNote.value = "Sin cambios";
};

const onlyPart = (changes: ParamChanges, part: ChangePart): ParamChanges => ({
  ...{ values: {}, texts: changes.texts, hours: [], publicData: {} },
  [part]: changes[part],
});

// One part goes back. Its notice is known by its kind: a newer value saved takes it away, also if it comes up after.
const undoPart = async (attempt: Attempt, part: ChangePart, what: string): Promise<void> => {
  const kind = `adminUndo ${crypto.randomUUID()}`;
  attempt.hideNotice = () => {
    toastList.value = toastList.value.filter(({ failure }) => failure?.kind !== kind);
  };
  await saveOrRetry(() => sendPart(attempt, part), {
    text: `No se pudieron volver los valores de antes${what}`,
    retriedText: `Volvieron los valores de antes${what}`,
    kind,
  });
  if (attempt.isOver) attempt.hideNotice();
};

// «Deshacer»: the values of before at once, saved for everyone; each part that fails says so by itself.
const undo = (store: Admin, before: ParamChanges): void => {
  showBefore(store, before);
  const parts = partsOf(before);
  for (const part of parts) {
    const attempt = startAttempt({ store, changes: onlyPart(before, part), isUndo: true });
    void undoPart(attempt, part, parts.length === 1 ? "" : ` (${partNames[part]})`);
  }
};

const offerUndo = (store: Admin, before: ParamChanges): void => {
  showToast({
    text: "Se guardaron los cambios",
    isOk: true,
    onUndo: () => undo(store, before),
    undoneText: countOf(before) === 1 ? "Volvió el valor de antes" : "Volvieron los valores de antes",
  });
};

// The notice says what is left to save; when «Reintentar» saves only a part, another one takes its place.
const sayFailed = (attempt: Attempt, failed: ChangePart[], isAll: boolean): void => {
  attempt.hideNotice = showFailure({
    text: failureText(failed, isAll),
    retriedText: "Se guardaron los cambios",
    isClosable: true,
    onRetry: async () => {
      const left = await sendLeft(attempt);
      if (left.length && left.length < failed.length && !attempt.isOver) {
        attempt.hideNotice();
        sayFailed(attempt, left, false);
      }
      return !left.length;
    },
  });
};

const save = async (store: Admin): Promise<void> => {
  const [changes, before] = [changesOf(store), beforeOf(store)];
  replaceSaves(store, changes);
  const attempt = startAttempt({ store, changes, isUndo: false });
  store.isSaving.value = true;
  const failed = await sendLeft(attempt);
  store.isSaving.value = false;
  if (!failed.length) offerUndo(store, before);
  else if (!attempt.isOver) sayFailed(attempt, failed, failed.length === partsOf(changes).length);
};

export const saveChanges = (store: Admin): SaveChanges => ({
  save: () => save(store),
  forget: () => forgetSaves(store),
});

// CU-02 RF-CF-02 RF-GE-02: «Guardar cambios», its «Deshacer» and, when something fails, the notice with «Reintentar», which
// sends again what was taken at the first try, never what was typed later.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { Admin } from "./createAdmin";
import { beforeOf, changesOf, countOf, partsOf, type ChangePart, type ParamChanges } from "./paramChanges";
import { sendPart, sendParts, type Sending } from "./sendChanges";
import { showHours, showPublic, showValues } from "./showInUse";

export interface SaveChanges {
  save: () => Promise<void>;
  // The changes were discarded: there is nothing left to try again.
  forget: () => void;
}

interface Attempt extends Sending {
  hideNotice: () => void;
}

const partNames: Record<ChangePart, string> = {
  values: "los parámetros",
  hours: "el horario del local",
  publicData: "los datos públicos",
};

const namesOf = (parts: ChangePart[]): string => parts.map((part) => partNames[part]).join(" y ");

const failureText = ({ changes }: Attempt, failed: ChangePart[]): string =>
  failed.length === partsOf(changes).length
    ? "No se pudieron guardar los cambios"
    : `Quedó sin guardar: ${namesOf(failed)}. Lo demás se guardó.`;

const showBefore = (store: Admin, { values, hours, publicData }: ParamChanges): void => {
  const inUse = [...store.savedHours.value];
  for (const { day, opening } of hours) inUse[day] = opening;
  showValues(store, { ...store.saved.value, ...values });
  showHours(store, inUse);
  showPublic(store, { ...store.savedPublic.value, ...publicData });
  store.idleNote.value = "Sin cambios";
};

// «Deshacer»: the values of before at once, saved for everyone; each part that fails says so by itself.
const undo = (store: Admin, before: ParamChanges): void => {
  showBefore(store, before);
  const parts = partsOf(before);
  for (const part of parts) {
    const what = parts.length === 1 ? "" : ` (${partNames[part]})`;
    void saveOrRetry(() => sendPart(store, { changes: before, isOver: false }, part), {
      text: `No se pudieron volver los valores de antes${what}`,
      retriedText: `Volvieron los valores de antes${what}`,
    });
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
const sayFailed = (store: Admin, attempt: Attempt, failed: ChangePart[]): void => {
  attempt.hideNotice = showFailure({
    text: failureText(attempt, failed),
    retriedText: "Se guardaron los cambios",
    isClosable: true,
    onRetry: async () => {
      const left = await sendParts(store, attempt, failed);
      if (left.length && left.length < failed.length && !attempt.isOver) {
        attempt.hideNotice();
        sayFailed(store, attempt, left);
      }
      return !left.length;
    },
  });
};

export const saveChanges = (store: Admin): SaveChanges => {
  let last: Attempt | null = null;
  const forget = (): void => {
    if (!last) return;
    last.isOver = true;
    last.hideNotice();
  };
  const save = async (): Promise<void> => {
    forget();
    const attempt: Attempt = { changes: changesOf(store), isOver: false, hideNotice: () => {} };
    last = attempt;
    const before = beforeOf(store);
    store.isSaving.value = true;
    const failed = await sendParts(store, attempt, partsOf(attempt.changes));
    store.isSaving.value = false;
    if (!failed.length) offerUndo(store, before);
    else if (!attempt.isOver) sayFailed(store, attempt, failed);
  };
  return { save, forget };
};

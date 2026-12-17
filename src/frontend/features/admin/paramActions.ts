// CU-02 RF-CF-02: the parameters typed wait for «Guardar cambios», which applies them to everyone; «Deshacer»
// saves the values of before.
import { saveOrRetry } from "@lib/ui/Toast/saveOrRetry";
import { showFailure } from "@lib/ui/Toast/showFailure";
import { showToast } from "@lib/ui/Toast/showToast";
import { readParamValue } from "@shared/admin/paramValue";
import type { ParamCell, ParamId, ParamValues } from "@shared/admin/types";
import { saveParams } from "./api";
import { textsOf, type Admin } from "./createAdmin";
import { paramText } from "./paramText";

export interface ParamActions {
  type: (id: ParamId, text: string) => void;
  // «Volver a …»: the field goes back to the initial value.
  backToInitial: (cell: ParamCell) => void;
  discard: () => void;
  // RF-CF-02: applies the changes to everyone; «Deshacer» brings the values of before back.
  save: () => Promise<void>;
}

type Values = Partial<ParamValues>;

// Only what changed goes: another user's change to another parameter is not undone.
const changesOf = (store: Admin): Values =>
  Object.fromEntries(
    store.changed.value.map((cell) => [cell.id, readParamValue(cell, store.typed.value[cell.id]) as number]),
  );

const show = (store: Admin, values: ParamValues, idleNote: string): void => {
  store.saved.value = values;
  store.typed.value = textsOf(store.cells, values);
  store.idleNote.value = idleNote;
};

// «Deshacer»: the values of before at once, saved for everyone.
const undo = (store: Admin, before: Values): void => {
  show(store, { ...store.saved.value, ...before }, "Sin cambios");
  void saveOrRetry(() => saveParams(before), {
    text: "No se pudieron volver los valores de antes",
    retriedText: "Volvieron los valores de antes",
  });
};

const offerUndo = (store: Admin, before: Values): void => {
  showToast({
    text: "Se guardaron los cambios",
    isOk: true,
    onUndo: () => undo(store, before),
    undoneText:
      Object.keys(before).length === 1 ? "Volvió el valor de antes" : "Volvieron los valores de antes",
  });
};

// What is typed and changed, saved; the fields then show the values in use.
const trySave = (store: Admin): Promise<boolean> =>
  saveParams(changesOf(store)).then(
    (values) => (show(store, values, "Guardado recién"), true),
    () => false,
  );

// RF-GE-02: if it fails, the typed values stay and the notice offers «Reintentar».
const save = async (store: Admin): Promise<void> => {
  const before = Object.fromEntries(store.changed.value.map(({ id }) => [id, store.saved.value[id]]));
  store.isSaving.value = true;
  const isDone = await trySave(store);
  store.isSaving.value = false;
  if (isDone) return offerUndo(store, before);
  showFailure({
    text: "No se pudieron guardar los cambios",
    retriedText: "Se guardaron los cambios",
    isClosable: true,
    onRetry: () => trySave(store),
  });
};

export const paramActions = (store: Admin): ParamActions => ({
  type: (id, text) => {
    store.typed.value = { ...store.typed.value, [id]: text };
  },
  backToInitial: (cell) => {
    store.typed.value = { ...store.typed.value, [cell.id]: paramText(cell, cell.initial) };
    showToast({ text: "Volvió a su valor inicial", isOk: true });
  },
  discard: () => {
    store.typed.value = textsOf(store.cells, store.saved.value);
  },
  save: () => save(store),
});

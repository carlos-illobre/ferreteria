// CU-02 RF-CF-02 RF-CF-04 RF-CF-16: the parameters typed, the shop's hours and «Datos públicos» wait for «Guardar
// cambios», which applies them to everyone; «Deshacer» saves the values of before.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { PublicSettingId } from "@shared/admin/publicSettings";
import type { ParamCell, ParamId } from "@shared/admin/types";
import { textsOf, type Admin } from "./createAdmin";
import { beforeOf, changesOf, countOf, saveChanges, show, type ParamChanges } from "./paramChanges";
import { paramText } from "./paramText";

export interface ParamActions {
  type: (id: ParamId, text: string) => void;
  // RF-CF-16: one of «Datos públicos», as typed.
  typePublic: (id: PublicSettingId, text: string) => void;
  // «Volver a …»: the field goes back to the initial value.
  backToInitial: (cell: ParamCell) => void;
  discard: () => void;
  // RF-CF-02: applies the changes to everyone; «Deshacer» brings the values of before back.
  save: () => Promise<void>;
}

// «Deshacer»: the values of before at once, saved for everyone.
const undo = (store: Admin, before: ParamChanges): void => {
  show(
    store,
    {
      values: { ...store.saved.value, ...before.values },
      hours: before.hours ?? store.savedHours.value,
      publicData: { ...store.savedPublic.value, ...before.publicData },
    },
    "Sin cambios",
  );
  void saveOrRetry(() => saveChanges(store, before), {
    text: "No se pudieron volver los valores de antes",
    retriedText: "Volvieron los valores de antes",
  });
};

const offerUndo = (store: Admin, before: ParamChanges): void => {
  showToast({
    text: "Se guardaron los cambios",
    isOk: true,
    onUndo: () => undo(store, before),
    undoneText: countOf(before) === 1 ? "Volvió el valor de antes" : "Volvieron los valores de antes",
  });
};

// What is typed and changed, saved; the fields then show the values in use.
const trySave = (store: Admin, changes: ParamChanges): Promise<boolean> =>
  saveChanges(store, changes).then(
    () => true,
    () => false,
  );

// RF-GE-02: if it fails, the typed values stay and the notice offers «Reintentar».
const save = async (store: Admin): Promise<void> => {
  const changes = changesOf(store);
  const before = beforeOf(store, changes);
  store.isSaving.value = true;
  const isDone = await trySave(store, changes);
  store.isSaving.value = false;
  if (isDone) return offerUndo(store, before);
  showFailure({
    text: "No se pudieron guardar los cambios",
    retriedText: "Se guardaron los cambios",
    isClosable: true,
    onRetry: () => trySave(store, changesOf(store)),
  });
};

export const paramActions = (store: Admin): ParamActions => ({
  type: (id, text) => {
    store.typed.value = { ...store.typed.value, [id]: text };
  },
  typePublic: (id, text) => {
    store.typedPublic.value = { ...store.typedPublic.value, [id]: text };
  },
  backToInitial: (cell) => {
    store.typed.value = { ...store.typed.value, [cell.id]: paramText(cell, cell.initial) };
    showToast({ text: "Volvió a su valor inicial", isOk: true });
  },
  discard: () => {
    store.typed.value = textsOf(store.cells, store.saved.value);
    store.typedHours.value = store.savedHours.value;
    store.typedPublic.value = store.savedPublic.value;
  },
  save: () => save(store),
});

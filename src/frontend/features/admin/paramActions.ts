// CU-02 RF-CF-02 RF-CF-04: the parameters typed and the shop's hours wait for «Guardar cambios», which applies them to
// everyone; «Deshacer» saves the values of before.
import { saveOrRetry } from "@lib/ui/Toast/saveOrRetry";
import { showFailure } from "@lib/ui/Toast/showFailure";
import { showToast } from "@lib/ui/Toast/showToast";
import { readParamValue } from "@shared/admin/paramValue";
import type { ParamCell, ParamId, ParamValues } from "@shared/admin/types";
import type { ShopHours } from "@shared/shopHours/shopHours";
import { saveParams, saveShopHours } from "./api";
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

// What goes: only the changed values (another user's change to another parameter is not undone), and the hours
// only when a day changed.
interface Changes {
  values: Partial<ParamValues>;
  hours: ShopHours | null;
}

const changesOf = (store: Admin): Changes => ({
  values: Object.fromEntries(
    store.changed.value.map((cell) => [cell.id, readParamValue(cell, store.typed.value[cell.id]) as number]),
  ),
  hours: store.changedDays.value.length ? store.typedHours.value : null,
});

const show = (
  store: Admin,
  { values, hours }: { values: ParamValues; hours: ShopHours },
  note: string,
): void => {
  store.saved.value = values;
  store.typed.value = textsOf(store.cells, values);
  store.savedHours.value = hours;
  store.typedHours.value = hours;
  store.idleNote.value = note;
};

// Both requests at once; each answers what is in use.
const saveChanges = async (store: Admin, { values, hours }: Changes): Promise<void> => {
  const [savedValues, savedHours] = await Promise.all([
    Object.keys(values).length ? saveParams(values) : store.saved.value,
    hours ? saveShopHours(hours) : store.savedHours.value,
  ]);
  show(store, { values: savedValues, hours: savedHours }, "Guardado recién");
};

// «Deshacer»: the values of before at once, saved for everyone.
const undo = (store: Admin, before: Changes): void => {
  const hours = before.hours ?? store.savedHours.value;
  show(store, { values: { ...store.saved.value, ...before.values }, hours }, "Sin cambios");
  void saveOrRetry(() => saveChanges(store, before), {
    text: "No se pudieron volver los valores de antes",
    retriedText: "Volvieron los valores de antes",
  });
};

const offerUndo = (store: Admin, before: Changes): void => {
  const count = Object.keys(before.values).length + (before.hours ? 1 : 0);
  showToast({
    text: "Se guardaron los cambios",
    isOk: true,
    onUndo: () => undo(store, before),
    undoneText: count === 1 ? "Volvió el valor de antes" : "Volvieron los valores de antes",
  });
};

// What is typed and changed, saved; the fields then show the values in use.
const trySave = (store: Admin, changes: Changes): Promise<boolean> =>
  saveChanges(store, changes).then(
    () => true,
    () => false,
  );

// RF-GE-02: if it fails, the typed values stay and the notice offers «Reintentar».
const save = async (store: Admin): Promise<void> => {
  const changes = changesOf(store);
  const before: Changes = {
    values: Object.fromEntries(
      Object.keys(changes.values).map((id) => [id, store.saved.value[id as ParamId]]),
    ),
    hours: changes.hours && store.savedHours.value,
  };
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
  backToInitial: (cell) => {
    store.typed.value = { ...store.typed.value, [cell.id]: paramText(cell, cell.initial) };
    showToast({ text: "Volvió a su valor inicial", isOk: true });
  },
  discard: () => {
    store.typed.value = textsOf(store.cells, store.saved.value);
    store.typedHours.value = store.savedHours.value;
  },
  save: () => save(store),
});

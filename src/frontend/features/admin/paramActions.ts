import { showToast } from "@lib/ui/index";
import { readParamValue } from "@shared/admin/paramValue";
import type { ParamCell } from "@shared/admin/types";
import { saveParams } from "./api";
import { textsOf, type Admin } from "./createAdmin";
import { paramText } from "./paramText";

export interface ParamActions {
  type: (id: string, text: string) => void;
  // «Volver a …»: the field goes back to the initial value.
  backToInitial: (cell: ParamCell) => void;
  discard: () => void;
  // RF-CF-02: applies the changes to everyone; «Deshacer» brings the values of before back.
  save: () => void;
}

const savedValues = (store: Admin): Record<string, number> => {
  const values = { ...store.saved.value };
  store.changed.value.forEach(
    (cell) => (values[cell.id] = readParamValue(cell, store.typed.value[cell.id] ?? "") ?? 0),
  );
  return values;
};

const restore = (store: Admin, values: Record<string, number>, count: number): void => {
  store.saved.value = values;
  store.typed.value = textsOf(store.cells, values);
  store.idleNote.value = "Sin cambios";
  showToast({
    text: count === 1 ? "Volvió el valor de antes" : "Volvieron los valores de antes",
    icon: "undo-2",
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
  save: () => {
    const before = store.saved.value;
    const count = store.changed.value.length;
    store.isSaving.value = true;
    void saveParams(savedValues(store)).then((values) => {
      store.isSaving.value = false;
      store.saved.value = values;
      store.typed.value = textsOf(store.cells, values);
      store.idleNote.value = "Guardado recién";
      showToast({
        text: "Se guardaron los cambios",
        isOk: true,
        onUndo: () => restore(store, before, count),
      });
    });
  },
});

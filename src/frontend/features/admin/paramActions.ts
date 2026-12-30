// CU-02 RF-CF-02 RF-CF-04 RF-CF-16: the parameters typed, the shop's hours and «Datos públicos» wait for «Guardar
// cambios», which applies them to everyone; «Deshacer» saves the values of before.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { AdminPublicId } from "@shared/admin/publicSettings";
import type { ParamCell, ParamId } from "@shared/admin/types";
import { textsOf, type Admin } from "./createAdmin";
import { paramText } from "./paramText";
import { saveChanges } from "./saveChanges";

export interface ParamActions {
  type: (id: ParamId, text: string) => void;
  // RF-CF-16: one of «Datos públicos», as typed.
  typePublic: (id: AdminPublicId, text: string) => void;
  // «Volver a …»: the field goes back to the initial value.
  backToInitial: (cell: ParamCell) => void;
  // Also what could not be saved: its notice goes, with «Reintentar».
  discard: () => void;
  // RF-CF-02: applies the changes to everyone; «Deshacer» brings the values of before back.
  save: () => Promise<void>;
}

export const paramActions = (store: Admin): ParamActions => {
  const { save, forget } = saveChanges(store);
  return {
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
      forget();
      store.typed.value = textsOf(store.cells, store.saved.value);
      store.typedHours.value = store.savedHours.value;
      store.typedPublic.value = store.savedPublic.value;
    },
    save,
  };
};

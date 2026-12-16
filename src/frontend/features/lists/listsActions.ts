import { batch } from "@preact/signals";
import { countText } from "@lib/format/countText";
import { showToast } from "@lib/ui/index";
import type { SupplierList } from "@shared/lists/types";
import type { Lists } from "./createLists";
import { listStageOf, type ListStage } from "./listStage";

export interface ListsActions {
  startImport: () => void;
  confirmVat: () => void;
  tellState: (list: SupplierList) => void;
  // RF-LP-18: the file as it was uploaded (the slice gets it from the backend).
  download: (list: SupplierList) => void;
}

// The simulated import: a step every 650 ms, then the window closes.
const STEP_MS = 650;
const STEPS = 4;
const DONE_MS = 700;

// The first list: the screen stops being empty and the side says «Primera importación».
const finish = (lists: Lists): void => {
  const { list, changedCount } = lists.data.sample;
  const isFirst = lists.side.value === "empty";
  const count = countText(list.productCount, "producto", { hasThousands: true });
  batch(() => {
    lists.importStep.value = null;
    lists.isImportShown.value = false;
    if (!isFirst) return;
    lists.lists.value = [list];
    lists.side.value = "first";
  });
  showToast({
    isOk: true,
    text: isFirst
      ? `Se importó ${list.supplier} · ${count} nuevos`
      : `Se importó ${list.supplier} · ${count}, ${countText(changedCount, "cambio", { hasThousands: true })} de precio`,
  });
};

const tick = (lists: Lists): void => {
  const done = (lists.importStep.value ?? 0) + 1;
  lists.importStep.value = done;
  if (done < STEPS) setTimeout(() => tick(lists), STEP_MS);
  else setTimeout(() => finish(lists), DONE_MS);
};

// A file no parser knows, or one two parsers recognise, stays in Anomalías (CU-04 alternative flows,
// RF-LP-02, RF-LP-04).
const stateNotes: Partial<Record<ListStage, (list: SupplierList) => string>> = {
  rejected: () => "Quedó en Anomalías: dos lectores la reconocen",
  unasked: () => "Avisado en Anomalías: desde ahí se pide el lector nuevo",
  waiting: (list) =>
    `Lector pedido el ${list.parserRequest?.on ?? ""}: cuando esté, la planilla se importa sola`,
  notRecognized: () => "El lector nuevo no la reconoce: sigue en Anomalías",
};

// openAnomalies: the toast of a file no reader takes offers to see it in Anomalías.
export const listsActions = (lists: Lists, openAnomalies: () => void): ListsActions => ({
  // The file is read in the background: closing the window does not stop it (CU-04).
  startImport: () => {
    if (lists.importStep.value !== null) return void (lists.isImportShown.value = true);
    batch(() => {
      lists.importStep.value = 0;
      lists.isImportShown.value = true;
    });
    // A moment later, so the window is in when the first step lights up.
    setTimeout(() => tick(lists), 120);
  },
  // Answered as the previous list, it only confirms; changed, it is noted in Anomalías (RF-LP-06).
  confirmVat: () => {
    const { supplier, previousHasVat } = lists.data.vatQuestion;
    const vat = `${supplier} · ${lists.hasVat.value ? "con" : "sin"} IVA`;
    lists.side.value = "summary";
    showToast({
      isOk: true,
      text:
        lists.hasVat.value === previousHasVat
          ? `Se importó ${vat}, como la vez anterior`
          : `Se importó ${vat}: quedó anotado en Anomalías`,
    });
  },
  tellState: (list) => {
    const text = stateNotes[listStageOf(list)]?.(list);
    if (text) showToast({ text, icon: "triangle-alert", action: { label: "Ver", onClick: openAnomalies } });
  },
  download: (list) => showToast({ text: `Se descargó «${list.file}»`, icon: "download" }),
});

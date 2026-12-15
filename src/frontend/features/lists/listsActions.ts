import { batch } from "@preact/signals";
import { formatThousands } from "@lib/format/formatThousands";
import { viewTransition } from "@lib/motion/viewTransition";
import { showToast } from "@lib/ui/index";
import type { SupplierList } from "@shared/lists/types";
import type { Lists } from "./createLists";

export interface ListsActions {
  startImport: () => void;
  confirmVat: () => void;
  tellState: (list: SupplierList) => void;
}

// docs/ux/maqueta lists.html doImport: a step every 650 ms, then the window closes.
const STEP_MS = 650;
const STEPS = 4;
const DONE_MS = 700;

// The first list: the screen stops being empty and the side says «Primera importación».
const finish = (lists: Lists): void => {
  const { list, changedCount } = lists.data.sample;
  const isFirst = lists.side.value === "empty";
  const count = formatThousands(list.productCount);
  viewTransition(
    () =>
      batch(() => {
        lists.importStep.value = null;
        lists.isImportShown.value = false;
        if (!isFirst) return;
        lists.lists.value = [list];
        lists.side.value = "first";
      }),
    { types: ["lists"] },
  );
  showToast({
    isOk: true,
    text: isFirst
      ? `Se importó ${list.supplier} · ${count} productos nuevos`
      : `Se importó ${list.supplier} · ${count} productos, ${formatThousands(changedCount)} cambios de precio`,
  });
};

const tick = (lists: Lists): void => {
  const done = (lists.importStep.value ?? 0) + 1;
  lists.importStep.value = done;
  if (done < STEPS) setTimeout(() => tick(lists), STEP_MS);
  else setTimeout(() => finish(lists), DONE_MS);
};

// A file no reader knows, or one two readers recognise, stays in Anomalías (CU-04 alternative flows).
const stateNote: Partial<Record<SupplierList["state"], string>> = {
  pending: "Avisado en Anomalías: «se pide un lector nuevo»",
  rejected: "Quedó en Anomalías: dos lectores la reconocen",
};

export const listsActions = (lists: Lists): ListsActions => ({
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
    viewTransition(() => (lists.side.value = "summary"), { types: ["lists"] });
    showToast({
      isOk: true,
      text:
        lists.hasVat.value === previousHasVat
          ? `Se importó ${vat}, como la vez anterior`
          : `Se importó ${vat}: quedó anotado en Anomalías`,
    });
  },
  tellState: (list) => {
    const text = stateNote[list.state];
    if (text) showToast({ text, icon: "triangle-alert" });
  },
});

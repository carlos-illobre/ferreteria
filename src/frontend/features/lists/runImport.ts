// CU-04 RF-LP-01 RF-LP-02 RF-LP-06: a file is uploaded and imported. The import window lights its steps once the
// answer is in (it can go on in the background), then the lists change; or the file is on its way (RF-LP-21) and a
// toast says so.
import { batch } from "@preact/signals";
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { countText } from "@modules/es-ar/shared/countText";
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import type { ImportAnswer, ListsData, SupplierList } from "@shared/lists/types";
import { importSheet } from "./api";
import { sideOf, type Lists } from "./createLists";

type Imported = Extract<ImportAnswer, { kind: "imported" }>;

// The steps light up one every 650 ms, then the window closes.
const STEP_MS = 650;
const STEPS = 4;
const DONE_MS = 700;

const thousands = { hasThousands: true };

export const applyListsData = (lists: Lists, data: ListsData): void => {
  lists.lists.value = data.lists;
  lists.pastImports.value = data.pastImports;
  lists.lastImport.value = data.lastImport;
  lists.unfinished.value = data.unfinished;
  lists.side.value = sideOf(data);
};

const close = (lists: Lists): void =>
  batch(() => {
    lists.importStep.value = null;
    lists.isImportShown.value = false;
  });

// A supplier's first list has only new products.
const finish = (lists: Lists, { data, list, changedCount }: Imported): void => {
  const count = countText(list.productCount, "producto", thousands);
  // An imported list is always some supplier's.
  const supplier = list.supplier as string;
  batch(() => {
    close(lists);
    applyListsData(lists, data);
  });
  showToast({
    isOk: true,
    text:
      lists.side.value === "first"
        ? `Se importó ${supplier} · ${count} nuevos`
        : `Se importó ${supplier} · ${count}, ${countText(changedCount, "cambio", thousands)} de precio`,
  });
};

const tick = (lists: Lists, answer: Imported): void => {
  const done = (lists.importStep.value as number) + 1;
  lists.importStep.value = done;
  if (done < STEPS) setTimeout(() => tick(lists, answer), STEP_MS);
  else setTimeout(() => finish(lists, answer), DONE_MS);
};

// RF-LP-21: it goes on by itself, or someone has to say something.
const tellReceived = ({ step }: SheetPath): void => {
  const isGoingOn = step.kind === "queued" || step.kind === "processing";
  showToast({
    text: isGoingOn ? "Recibida, la estamos procesando" : "Recibida: falta algo para poder importarla",
    icon: isGoingOn ? "hourglass" : "info",
  });
};

// RF-LP-20: the sheet in force again: nothing was done.
const tellSame = ({ supplier }: SupplierList): void => {
  showToast({ text: `La planilla de ${supplier} ya está importada`, icon: "info" });
};

// What the import ended in: the steps light up and the lists change; or the sheet is the one in force; or it is on its way.
const reveal = (lists: Lists, answer: ImportAnswer): void => {
  if (answer.kind === "imported") {
    lists.importing.value = { file: answer.list.file, productCount: answer.list.productCount };
    // A moment later, so the window is in when the first step lights up.
    return void setTimeout(() => tick(lists, answer), 120);
  }
  close(lists);
  applyListsData(lists, answer.data);
  if (answer.kind === "same") return tellSame(answer.list);
  tellReceived(answer.path);
};

export interface SheetImport {
  file: File;
  // The same import, however many times it is tried (sheetImport).
  send: () => Promise<ImportAnswer>;
}
export const sheetImport = (file: File): SheetImport => ({
  file,
  send: sameKey((key) => importSheet(file, key)),
});

// Resolves whether the file got an answer; if not, the window closes and nothing on screen changes.
export const runImport = async (lists: Lists, { file, send }: SheetImport): Promise<boolean> => {
  batch(() => {
    lists.importStep.value = 0;
    lists.isImportShown.value = true;
    lists.importing.value = { file: file.name, productCount: 0 };
  });
  const answer = await send().catch(() => null);
  if (answer) reveal(lists, answer);
  else close(lists);
  return answer !== null;
};

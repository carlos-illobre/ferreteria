// CU-04 RF-LP-01 RF-LP-06 RF-LP-18: what the user does in Planillas. What fails to import says so with «Reintentar» and leaves the screen as it was (RF-GE-02).
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import type { ListsData, SupplierList } from "@shared/lists/types";
import { getSheetFile } from "./api";
import { leaveSheet } from "./leaveSheet";
import type { Lists } from "./createLists";
import { pathChoices, type PathChoices } from "./pathChoices";
import { applyListsData, runImport, sheetImport } from "./runImport";
import { tellState } from "./tellState";

export interface ListsActions extends PathChoices {
  startImport: (file: File) => void;
  // RF-LP-21: a sheet that is not imported yet leaves Planillas.
  discard: (sheet: Pick<UnfinishedSheet, "sheetId" | "file">) => void;
  // RF-LP-21: a sheet on its way moved on.
  refresh: (data: ListsData) => void;
  tellState: (list: SupplierList) => void;
  // RF-LP-18: the file as it was uploaded.
  download: (list: SupplierList) => void;
}

const failed = {
  text: "No se pudo importar la planilla",
  retriedText: "Se subió la planilla",
  isClosable: true,
};

// The file is read in the background: closing the window does not stop it (CU-04).
const startImport = (lists: Lists, file: File, go: (address: string) => void): void => {
  if (lists.importStep.value !== null) return void (lists.isImportShown.value = true);
  const sheet = sheetImport(file, go);
  void runImport(lists, sheet).then(
    (isAnswered) => isAnswered || showFailure({ ...failed, onRetry: () => runImport(lists, sheet) }),
  );
};

// go: to another screen (Anomalías, a sheet's question).
export const listsActions = (lists: Lists, go: (address: string) => void): ListsActions => ({
  ...pathChoices(lists, go),
  startImport: (file) => startImport(lists, file, go),
  discard: (sheet) => leaveSheet(lists, sheet),
  // While an import is being shown, its own answer changes the lists.
  refresh: (data) => {
    if (lists.importStep.value === null) applyListsData(lists, data);
  },
  tellState: (list) => tellState(list, () => go("/anomalies")),
  download: (list) => {
    void getSheetFile(list);
    showToast({ text: `Se descargó «${list.file}»`, icon: "download" });
  },
});

// CU-04 RF-LP-01 RF-LP-06 RF-LP-18: what the user does in Planillas. What fails to import says so with «Reintentar» and leaves the screen as it was (RF-GE-02).
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import type { ListsData, SupplierList } from "@shared/lists/types";
import { getSheetFile } from "./api";
import { leaveSheet } from "./leaveSheet";
import type { Lists } from "./createLists";
import { applyListsData, runImport, sheetImport } from "./runImport";
import { tellState } from "./tellState";

export interface ListsActions {
  startImport: (file: File) => void;
  // RF-LP-21: a sheet that is not imported yet leaves Planillas.
  discard: (sheet: UnfinishedSheet) => void;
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
const startImport = (lists: Lists, file: File): void => {
  if (lists.importStep.value !== null) return void (lists.isImportShown.value = true);
  const sheet = sheetImport(file);
  void runImport(lists, sheet).then(
    (isAnswered) => isAnswered || showFailure({ ...failed, onRetry: () => runImport(lists, sheet) }),
  );
};

// openAnomalies: the toast of a file no reader takes offers to see it in Anomalías.
export const listsActions = (lists: Lists, openAnomalies: () => void): ListsActions => ({
  startImport: (file) => startImport(lists, file),
  discard: (sheet) => leaveSheet(lists, sheet),
  // While an import is being shown, its own answer changes the lists.
  refresh: (data) => {
    if (lists.importStep.value === null) applyListsData(lists, data);
  },
  tellState: (list) => tellState(list, openAnomalies),
  download: (list) => {
    void getSheetFile(list);
    showToast({ text: `Se descargó «${list.file}»`, icon: "download" });
  },
});

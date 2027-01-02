// CU-04 RF-LP-01 RF-LP-06 RF-LP-18: what the user does in Planillas. What fails to import or to save the VAT
// answer says so with «Reintentar» and leaves the screen as it was (RF-GE-02).
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { ImportAnswer, SupplierList, VatQuestion } from "@shared/lists/types";
import { getSheetFile, saveVatAnswer } from "./api";
import { importAnyway, leaveWaiting } from "./settleWaiting";
import type { Lists } from "./createLists";
import { applyListsData, runImport, sheetImport } from "./runImport";
import { tellState } from "./tellState";

export interface ListsActions {
  startImport: (file: File) => void;
  confirmVat: () => Promise<void>;
  // RF-LP-20: what to do with the sheet that waits for someone to be sure.
  importWaiting: () => void;
  discardWaiting: () => void;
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
const startImport = (lists: Lists, file: File, openAnomalies: () => void): void => {
  if (lists.importStep.value !== null) return void (lists.isImportShown.value = true);
  const sheet = sheetImport(file, openAnomalies);
  void runImport(lists, sheet).then(
    (isAnswered) => isAnswered || showFailure({ ...failed, onRetry: () => runImport(lists, sheet) }),
  );
};

// Answered as the previous list, it only confirms; changed, it is noted in Anomalías (RF-LP-06).
const saidVat = (question: VatQuestion, hasVat: boolean): string => {
  const vat = `${question.supplier} · ${hasVat ? "con" : "sin"} IVA`;
  if (question.previousHasVat === null) return `Se importó ${vat}`;
  return hasVat === question.previousHasVat
    ? `Se importó ${vat}, como la vez anterior`
    : `Se importó ${vat}: quedó anotado en Anomalías`;
};

// The same answer to the same question is saved once, from «Reintentar» or from «Confirmar» again.
let last: { question: VatQuestion; hasVat: boolean; send: () => Promise<ImportAnswer> } | null = null;
const vatAnswerOf = (question: VatQuestion, hasVat: boolean): Promise<ImportAnswer> => {
  if (last?.question !== question || last.hasVat !== hasVat)
    last = { question, hasVat, send: sameKey((key) => saveVatAnswer(question, hasVat, key)) };
  return last.send();
};

// Resolves whether it was saved; the question stays on screen until it is.
const answerVat = async (lists: Lists): Promise<boolean> => {
  const question = lists.vatQuestion.value as VatQuestion;
  const hasVat = lists.hasVat.value;
  const answer = await vatAnswerOf(question, hasVat).catch(() => null);
  if (answer?.kind !== "imported") return false;
  applyListsData(lists, answer.data);
  showToast({ isOk: true, text: saidVat(question, hasVat) });
  return true;
};

// openAnomalies: the toast of a file no reader takes offers to see it in Anomalías.
export const listsActions = (lists: Lists, openAnomalies: () => void): ListsActions => ({
  startImport: (file) => startImport(lists, file, openAnomalies),
  confirmVat: async () => {
    if (await answerVat(lists)) return;
    showFailure({ ...failed, retriedText: "Se importó la planilla", onRetry: () => answerVat(lists) });
  },
  importWaiting: () => importAnyway(lists, openAnomalies),
  discardWaiting: () => leaveWaiting(lists),
  tellState: (list) => tellState(list, openAnomalies),
  download: (list) => {
    void getSheetFile(list);
    showToast({ text: `Se descargó «${list.file}»`, icon: "download" });
  },
});

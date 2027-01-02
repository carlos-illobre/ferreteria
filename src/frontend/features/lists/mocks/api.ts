// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual tests
// and the stores' tests.
import { canDo } from "@domain/Access/canDo";
import { HttpError } from "@lib/http/HttpError";
import type { SheetViewData } from "@shared/lists/sheetTypes";
import type { ImportAnswer, ListsData, SupplierList, VatQuestion } from "@shared/lists/types";
import { lastImport } from "./lastImport";
import { pastImports } from "./pastImports";
import { sheetViews } from "./sheetViews";
import { firstList, supplierLists } from "./supplierLists";

export {
  answerSheet,
  confirmSample,
  correctSheet,
  decideSheet,
  getSheetPath,
  getUnanswered,
  redoRecipe,
  undoCorrection,
} from "./sheetPathApi";

const all = (): ListsData => ({ lists: supplierLists, pastImports, lastImport, vatQuestion: null });

// RF-VP-31: what the server sends whoever only sees the sheets.
const seen = (): ListsData => ({
  lists: supplierLists.map((list) => {
    const one = { ...list };
    delete one.fileUrl;
    return one;
  }),
  pastImports: [],
  lastImport: null,
  vatQuestion: null,
});

const data = (): ListsData => (canDo("lists.import") ? all() : seen());

export const getListsData = async (): Promise<ListsData> => data();

// Any file reads as 3GE's sample list (2.180 products, 1.204 prices changed); the screen keeps what it shows.
export const importSheet: (file: File, key: string) => Promise<ImportAnswer> = async () => ({
  kind: "imported",
  data: data(),
  list: firstList,
  changedCount: 1204,
});

// The VAT question answered: the list it was about, imported.
export const saveVatAnswer: (
  question: VatQuestion,
  isWithVat: boolean,
  key: string,
) => Promise<ImportAnswer> = async (question) => ({
  kind: "imported",
  data: data(),
  list: { ...firstList, supplier: question.supplier, file: question.file, productCount: question.readCount },
  changedCount: 0,
});

// RF-LP-20: the mocks have no sheet waiting for someone to be sure: the tests give it.
export const importWaiting: (list: SupplierList, key: string) => Promise<ImportAnswer> = async (list) => ({
  kind: "imported",
  data: data(),
  list: { ...firstList, file: list.file },
  changedCount: 1,
});
export const discardWaiting: (list: SupplierList, key: string) => Promise<ListsData> = async () => data();

// CU-27: without that sheet, as the server answers.
export const getSheetView = async (id: string): Promise<SheetViewData> => {
  const view = sheetViews[id];
  if (!view) {
    const message = "The sheet is not kept any more.";
    throw new HttpError({ kind: "loadFailed", status: 404, code: "sheet_not_found", message });
  }
  return {
    ...view,
    tabs: view.tabs(),
    ...(canDo("lists.import") ? { fileUrl: `/api/files/${id}.xlsx` } : {}),
  };
};

// RF-LP-18: the mocks keep no files.
export const getSheetFile: (list: Pick<SupplierList, "file" | "fileUrl">) => Promise<void> = async () =>
  undefined;

// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual tests
// and the stores' tests.
import { canDo } from "@domain/Access/canDo";
import { HttpError } from "@lib/http/HttpError";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import type { ServerEvents } from "@shared/events/types";
import type { ChangeListVat } from "@shared/lists/sheetPathTypes";
import type { SheetViewData } from "@shared/lists/sheetTypes";
import type { ImportAnswer, ListsData, SupplierList } from "@shared/lists/types";
import { lastImport } from "./lastImport";
import { pastImports } from "./pastImports";
import { sheetViews } from "./sheetViews";
import { unfinishedSheets } from "./sheetPathApi";
import { firstList, supplierLists } from "./supplierLists";

export {
  answerSheet,
  decideSheet,
  getSheetPath,
  getUnanswered,
  redoRecipe,
  undoAnswer,
} from "./sheetPathApi";

const all = (): ListsData => ({
  lists: supplierLists,
  pastImports,
  lastImport,
  unfinished: unfinishedSheets(),
});

// RF-VP-31: what the server sends whoever only sees the sheets.
const seen = (): ListsData => ({
  lists: supplierLists.map((list) => {
    const one = { ...list };
    delete one.fileUrl;
    return one;
  }),
  pastImports: [],
  lastImport: null,
  unfinished: [],
});

const data = (): ListsData => (canDo("lists.import") ? all() : seen());

export const getListsData = async (): Promise<ListsData> => data();

// Any file reads as 3GE's sample list (2.180 products, 1.204 prices changed), but one called «repetida», which is the one in force; the screen
// keeps what it shows.
export const importSheet: (file: File, key: string) => Promise<ImportAnswer> = async ({ name }) =>
  name.startsWith("repetida")
    ? {
        ...{ kind: "same", data: data(), list: supplierLists[1] as SupplierList },
        inForce: { by: "Ana Pérez", on: "02/12" },
      }
    : { kind: "imported", data: data(), list: firstList, changedCount: 1204 };

// RF-LP-21: the server's event: nothing moves by itself here.
export const listenListsChanged: (listener: (data: ListsData) => void) => () => void = () => () => undefined;

// Nothing moves by itself either, but the one notice a visual test asks for, in the browser's storage of the page.
const noticed: ServerEvents["listSheetChanged"] = {
  ...{ sheetId: "unanswered", step: "question" },
  notice: {
    text: "Una pregunta sobre la planilla «Lista mayorista diciembre 2026.xlsx»",
    action: "Contestar",
  },
};
export const listenSheetChanged: (
  listener: (changed: ServerEvents["listSheetChanged"] | null) => void,
) => () => void = (listener) => {
  if (sessionValue.read("mock-notice")) listener(noticed);
  return () => undefined;
};

export const discardSheet: (sheetId: string, key: string) => Promise<ListsData> = async () => data();

export const changeListVat: (change: ChangeListVat, key: string) => Promise<ListsData> = async ({
  sheetId,
  isWithVat,
}) => {
  const vat = { label: isWithVat ? "Con IVA" : "Sin IVA", source: "respondido al importar" };
  const now = data();
  return { ...now, lists: now.lists.map((list) => (list.sheetId === sheetId ? { ...list, vat } : list)) };
};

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

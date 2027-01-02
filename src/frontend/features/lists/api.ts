// CU-04 RF-LP-01 RF-LP-06 RF-LP-10 RF-LP-18: Planillas against the backend (ADR-0028); mocks/api.ts has the same
// exports.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import type { ServerEvents } from "@shared/events/types";
import type {
  AnswerSheet,
  ChangeListVat,
  DecideSheet,
  SheetPath,
  Unanswered,
  UndoAnswer,
} from "@shared/lists/sheetPathTypes";
import type { SheetViewData } from "@shared/lists/sheetTypes";
import type { ImportAnswer, ListsData, SupplierList } from "@shared/lists/types";

const types: Record<string, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
  csv: "text/csv",
};

export const getListsData = (): Promise<ListsData> => http.get("/api/lists/lists");

// The sheet goes up first (ADR-0026), with the type its name says (a browser may give a CSV none); the server
// judges the content. Then it is imported: its format is looked for (RF-LP-02).
export const importSheet = async (file: File, key: string): Promise<ImportAnswer> => {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const sent = new Blob([file], { type: types[extension] ?? "text/csv" });
  const { file: stored } = await http.upload<{ file: string }>("/api/lists/sheet", sent, `${key}-file`);
  return http.post("/api/lists/import", { file: stored, fileName: file.name }, key);
};

// RF-LP-21: a sheet on its way is in another step; null: the channel was cut and is back, so any may be.
export const listenSheetChanged = (
  listener: (changed: ServerEvents["listSheetChanged"] | null) => void,
): (() => void) => listenServerEvent("listSheetChanged", listener, { onMissed: () => listener(null) });

// RF-LP-21: a sheet on its way is in another step: the lists as they are now; only while the screen is visible (RNF-14).
export const listenListsChanged = (listener: (data: ListsData) => void): (() => void) => {
  // Without an answer the screen keeps what it had.
  const ask = (): void => void getListsData().then(listener, () => undefined);
  return listenServerEvent("listSheetChanged", ask, { onMissed: ask });
};

// RF-LP-21: a sheet that is not imported yet leaves Planillas.
export const discardSheet = (sheetId: string, key: string): Promise<ListsData> =>
  http.post("/api/lists/discard", { sheetId }, key);

// RF-LP-06: «¿Incluye IVA?» of the list in force was answered wrong.
export const changeListVat = (change: ChangeListVat, key: string): Promise<ListsData> =>
  http.post("/api/lists/vat", change, key);

// CU-27, ADR-0059: a supplier's sheet to be seen.
export const getSheetView = (id: string): Promise<SheetViewData> =>
  http.get(`/api/lists/sheetView/${encodeURIComponent(id)}`);

// RF-LP-18: the file as it was uploaded, with its name.
export const getSheetFile = async (list: Pick<SupplierList, "file" | "fileUrl">): Promise<void> => {
  const link = document.createElement("a");
  link.href = list.fileUrl ?? "";
  link.download = list.file;
  link.click();
};

// RF-LP-02 RF-LP-20, ADR-0067 §7: a sheet on its way. What each answers, and its refusals: @shared/lists/sheetPathTypes.
// product: «Ver otro producto», from 0.
export const getSheetPath = (sheetId: string, product = 0): Promise<SheetPath> =>
  http.get(`/api/lists/path/${encodeURIComponent(sheetId)}?product=${product}`);

export const answerSheet = (answer: AnswerSheet, key: string): Promise<SheetPath> =>
  http.post("/api/lists/answer", answer, key);

export const decideSheet = (decision: DecideSheet, key: string): Promise<SheetPath> =>
  http.post("/api/lists/decide", decision, key);

// «Deshacer» the last answer, until the list is imported.
export const undoAnswer = (undone: UndoAnswer, key: string): Promise<SheetPath> =>
  http.post("/api/lists/undoAnswer", undone, key);

// «Rehacer la receta» of a sheet in force: the prices and the recipe of now go on meanwhile.
export const redoRecipe = (sheetId: string, key: string): Promise<SheetPath> =>
  http.post("/api/lists/redoRecipe", { sheetId }, key);

// The number of the menu.
export const getUnanswered = async (): Promise<number> =>
  (await http.get<Unanswered>("/api/lists/unanswered")).count;

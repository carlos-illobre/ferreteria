// CU-04 RF-LP-01 RF-LP-06 RF-LP-10 RF-LP-18: Planillas against the backend (ADR-0028); mocks/api.ts has the same
// exports.
import { http } from "@lib/http/http";
import type { SheetViewData } from "@shared/lists/sheetTypes";
import type { ImportAnswer, ListsData, SupplierList, VatQuestion } from "@shared/lists/types";

const types: Record<string, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
  csv: "text/csv",
};

export const getListsData = (): Promise<ListsData> => http.get("/api/lists/lists");

// The sheet goes up first (ADR-0026), with the type its name says (a browser may give a CSV none); the server
// judges the content. Then it is imported: every parser is tried (RF-LP-02).
export const importSheet = async (file: File, key: string): Promise<ImportAnswer> => {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const sent = new Blob([file], { type: types[extension] ?? "text/csv" });
  const { file: stored } = await http.upload<{ file: string }>("/api/lists/sheet", sent, `${key}-file`);
  return http.post("/api/lists/import", { file: stored, fileName: file.name, isWithVat: null }, key);
};

// RF-LP-06: the answer to «¿Incluye IVA?» imports the sheet the question is about.
export const saveVatAnswer = (
  question: VatQuestion,
  isWithVat: boolean,
  key: string,
): Promise<ImportAnswer> =>
  http.post("/api/lists/import", { file: question.upload, fileName: question.file, isWithVat }, key);

const storedOf = ({ fileUrl = "" }: SupplierList): string => fileUrl.replace("/api/files/", "");

// RF-LP-20: a sheet that waits for someone to be sure: «Importar igual», over the doubts it shows, or «No importar».
export const importWaiting = (list: SupplierList, key: string): Promise<ImportAnswer> =>
  http.post(
    "/api/lists/import",
    { file: storedOf(list), fileName: list.file, isWithVat: null, isSure: true },
    key,
  );
export const discardWaiting = (list: SupplierList, key: string): Promise<ListsData> =>
  http.post("/api/lists/discard", { sheetId: list.sheetId }, key);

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

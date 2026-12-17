// Tests only: the store of Planillas loaded from the mocks, with what its tests look at (ADR-0046 «Stores del
// frontend»).
import { vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@lib/ui/Toast/toastList";
import type { ListsData, SupplierList, VatQuestion } from "@shared/lists/types";
import * as api from "./api";
import { createLists } from "./createLists";
import type { ListsStore } from "./ListsContext";
import { listsActions } from "./listsActions";

export const openAnomalies = vi.fn();
export const loaded = async (): Promise<ListsStore> => {
  const lists = createLists(await api.getListsData());
  return { ...lists, ...listsActions(lists, openAnomalies) };
};
export const toast = (): (typeof toastList.value)[number] | undefined => toastList.value.at(-1);
export const failure = (kind: HttpErrorKind): HttpError =>
  new HttpError({ kind, status: kind === "sessionExpired" ? 401 : 0, code: null, message: kind });
export const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
export const file = new File(["x"], "lista.xlsx");
export const question: VatQuestion = {
  supplier: "IXNOVA",
  file: "IXNOVA lista 49.xlsx",
  readCount: 4122,
  previousHasVat: false,
  previousNote: "Marcado: lo que respondiste el 25/11.",
  sample: [],
  upload: `${"a".repeat(64)}.xlsx`,
};
export const data = async (): Promise<ListsData> => api.getListsData();
export const pending = (list: Partial<SupplierList>): SupplierList => ({
  supplier: null,
  file: "precios.xlsx",
  importedAt: "Hoy, 10:00",
  productCount: 0,
  offerCount: 0,
  vat: null,
  state: "pending",
  ...list,
});

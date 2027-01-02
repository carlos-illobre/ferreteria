// Tests only: the store of Planillas loaded from the mocks, with what its tests look at (ADR-0046 «Stores del
// frontend»).
import { vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import type { UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import type { ListsData, SupplierList } from "@shared/lists/types";
import * as api from "./api";
import { createLists } from "./createLists";
import type { ListsStore } from "./ListsContext";
import { listsActions } from "./listsActions";

// Where the screen was taken.
export const go = vi.fn();
export const loaded = async (): Promise<ListsStore> => {
  const lists = createLists(await api.getListsData());
  return { ...lists, ...listsActions(lists, go) };
};
export const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
export const file = new File(["x"], "lista.xlsx");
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
export const waiting: UnfinishedSheet = {
  ...{
    sheetId: "new",
    name: "precios.xlsx",
    file: "precios.xlsx",
    uploadedAt: "Hoy, 10:00",
    step: "question",
  },
  ...{ text: "¿De qué proveedor es esta lista?", next: "La puede contestar cualquiera que importe listas." },
};

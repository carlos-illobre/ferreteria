import { devCase } from "@lib/dev/devCase";
import type { ImportSummary, PriceImport, SupplierList, VatQuestion } from "@shared/lists/types";
import { lastImport } from "./mocks/lastImport";
import { pastImports } from "./mocks/pastImports";
import { firstList, pendingList, rejectedList, supplierLists } from "./mocks/supplierLists";
import { vatQuestion } from "./mocks/vatQuestion";

// What the side card shows: the last import, the VAT question, the first import or nothing yet.
export type ListsSide = "summary" | "vat" | "first" | "empty";

export interface ListsData {
  lists: SupplierList[];
  pastImports: PriceImport[];
  side: ListsSide;
  lastImport: ImportSummary;
  vatQuestion: VatQuestion;
  // The file the simulated import reads: how many prices it changes and how many rows it cannot read.
  sample: { list: SupplierList; changedCount: number; unreadCount: number };
}

// ?case= (development only) is the case of the mockup's «Estados» panel.
const listsOf = (name: string | null): SupplierList[] => {
  if (name === "empty") return [];
  if (name === "pending") return [...supplierLists, pendingList];
  if (name === "rejected") return [...supplierLists, rejectedList];
  return supplierLists;
};

const sideOf = (name: string | null): ListsSide => {
  if (name === "empty") return "empty";
  return name === "iva" ? "vat" : "summary";
};

// Mock data until the backend exists (CU-04).
export const getListsData = async (): Promise<ListsData> => {
  const name = devCase();
  return {
    lists: listsOf(name),
    pastImports: name === "empty" ? [] : pastImports,
    side: sideOf(name),
    lastImport,
    vatQuestion,
    sample: { list: firstList, changedCount: 1204, unreadCount: 4 },
  };
};

// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import type { ImportSummary, PriceImport, SupplierList, VatQuestion } from "@shared/lists/types";
import { lastImport } from "./lastImport";
import { pastImports } from "./pastImports";
import { firstList, supplierLists } from "./supplierLists";
import { vatQuestion } from "./vatQuestion";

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

// Mock data until the backend exists (CU-04).
export const getListsData = async (): Promise<ListsData> => ({
  lists: supplierLists,
  pastImports,
  side: "summary",
  lastImport,
  vatQuestion,
  sample: { list: firstList, changedCount: 1204, unreadCount: 4 },
});

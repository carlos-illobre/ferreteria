// RF-VP-05 RF-VP-31, ADR-0059 §7: Planillas for whoever only sees the sheets: the lists, without the address their files
// are downloaded from, and nothing of the imports.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ListsData, SupplierList } from "@shared/lists/types";
import { supplierLists } from "./supplierLists";

const withoutFile = (list: SupplierList): SupplierList => {
  const seen = { ...list };
  delete seen.fileUrl;
  return seen;
};

export const seenLists = async (db: Kysely<Database>, now: Date): Promise<ListsData> => ({
  lists: (await supplierLists(db, now)).map(withoutFile),
  pastImports: [],
  lastImport: null,
  vatQuestion: null,
});

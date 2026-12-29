// Mocks mode (ADR-0046): the device's copy of the catalog in memory, already holding the invented products, so
// the finders and Productos show them from the first frame.
import type { CatalogChanges } from "@shared/catalog/types";
import type { StoredCatalog } from "../catalogDb";
import { mergeRows } from "../mergeRows";
import { mockRows } from "./mockRows";

export type { StoredCatalog } from "../catalogDb";

export const firstRows = mockRows;

const invented: StoredCatalog = { databaseId: "invented", version: 1, rows: mockRows };
let stored = invented;

export const readCatalog = async (): Promise<StoredCatalog | null> => stored;

export const writeCatalog = async (changes: CatalogChanges, isFull: boolean): Promise<void> => {
  stored = {
    databaseId: changes.databaseId,
    version: changes.version,
    rows: isFull ? changes.rows : mergeRows(stored.rows, changes),
    bestSellers: changes.bestSellers ?? stored.bestSellers,
  };
};

// The invented catalog is the server's too: the next session finds it again.
export const deleteCatalog = async (): Promise<void> => {
  stored = invented;
};

// Mocks mode (ADR-0046): the device's copy of the catalog in memory, already holding the invented products, so
// the finders and Productos show them from the first frame.
import type { CatalogChanges } from "@shared/catalog/types";
import type { StoredCatalog } from "../catalogDb";
import { mergeRows } from "../mergeRows";
import { mockRows } from "./mockRows";

export type { StoredCatalog } from "../catalogDb";

export const firstRows = mockRows;

let stored: StoredCatalog = { version: 1, rows: mockRows };

export const readCatalog = async (): Promise<StoredCatalog | null> => stored;

export const writeCatalog = async (changes: CatalogChanges, isFull: boolean): Promise<void> => {
  stored = { version: changes.version, rows: isFull ? changes.rows : mergeRows(stored.rows, changes) };
};

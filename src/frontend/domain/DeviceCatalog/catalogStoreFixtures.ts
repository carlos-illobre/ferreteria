// Tests only (ADR-0046): the device's copy of the catalog in an invented browser database, page by page.
import "fake-indexeddb/auto";
import { vi } from "vitest";
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";
import type * as CatalogStore from "./catalogStore";
import { mockRows } from "./mocks/mockRows";

type PlainRow = [string, number | null];

export const oneByOne = vi.spyOn(IDBObjectStore.prototype, "getAll");
export const row = (n: number, stock = 1): CatalogRow => ({
  ...(mockRows[0] as CatalogRow),
  id: `p-${String(n).padStart(5, "0")}`,
  stock,
});
export const rowsOf = (count: number): CatalogRow[] => Array.from({ length: count }, (_, n) => row(n));
export const changesOf = (
  version: number,
  rows: CatalogRow[],
  deletedIds: string[] = [],
): CatalogChanges => ({
  ...{ databaseId: "one", version, rows, deletedIds },
});

export const plain = (rows: CatalogRow[]): PlainRow[] => rows.map(({ id, stock }) => [id, stock]);

// A page just opened on this device.
export const page = async (): Promise<typeof CatalogStore> => {
  vi.resetModules();
  oneByOne.mockClear();
  return import("./catalogStore");
};
export const read = async (): Promise<{
  version: number | undefined;
  rows: PlainRow[] | null;
  isSlow: boolean;
}> => {
  const kept = await (await page()).readCatalog();
  const rows = kept && plain(kept.rows).sort();
  return { version: kept?.version, rows, isSlow: oneByOne.mock.calls.length > 0 };
};

// What the app wrote before there was a piece, and what a tab still open with it writes.
export const writtenBefore = async (
  version: number,
  rows: CatalogRow[],
  { format = 1, databaseId = "one" }: { format?: number; databaseId?: string | null } = {},
): Promise<void> => {
  const db = await new Promise<IDBDatabase>((resolve) => {
    const request = indexedDB.open("ferrebress-catalog", format);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("rows", { keyPath: "id" });
      request.result.createObjectStore("meta");
    };
    request.onsuccess = () => resolve(request.result);
  });
  const transaction = db.transaction(["rows", "meta"], "readwrite");
  for (const each of rows) transaction.objectStore("rows").put(each);
  transaction.objectStore("meta").put(databaseId, "databaseId");
  transaction.objectStore("meta").put(version, "version");
  await new Promise((resolve) => (transaction.oncomplete = resolve));
  db.close();
};

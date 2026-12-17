// ADR-0029 §1: the device's copy of the catalog, in IndexedDB: the rows by id and the version they are at. Mocks
// mode puts mocks/catalogDb.ts in its place.
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";

export interface StoredCatalog {
  version: number;
  rows: CatalogRow[];
}

// What the finders have before the copy is read: nothing on a device (mocks mode: the invented products).
export const firstRows: CatalogRow[] = [];

const openDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open("ferrebress-catalog", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("rows", { keyPath: "id" });
      request.result.createObjectStore("meta");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("indexedDB"));
  });

let opened: Promise<IDBDatabase> | null = null;
const db = (): Promise<IDBDatabase> => (opened ??= openDb());

const resultOf = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("indexedDB"));
  });

// null: nothing kept yet (the first time, or the device's storage was cleared).
export const readCatalog = async (): Promise<StoredCatalog | null> => {
  const transaction = (await db()).transaction(["rows", "meta"], "readonly");
  const [version, rows] = await Promise.all([
    resultOf<unknown>(transaction.objectStore("meta").get("version")),
    resultOf<CatalogRow[]>(transaction.objectStore("rows").getAll()),
  ]);
  return typeof version === "number" ? { version, rows } : null;
};

// Only what changed is written; the whole catalog replaces what was kept.
export const writeCatalog = async (
  { version, rows, deletedIds }: CatalogChanges,
  isFull: boolean,
): Promise<void> => {
  const transaction = (await db()).transaction(["rows", "meta"], "readwrite");
  const kept = transaction.objectStore("rows");
  if (isFull) kept.clear();
  for (const row of rows) kept.put(row);
  for (const id of deletedIds) kept.delete(id);
  transaction.objectStore("meta").put(version, "version");
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("indexedDB"));
  });
};

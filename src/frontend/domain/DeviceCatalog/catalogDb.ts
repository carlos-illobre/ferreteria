// ADR-0029 §1: the device's copy of the catalog, in IndexedDB: the rows by id, the version they are at and
// the database they come from (§4). Mocks
// mode puts mocks/catalogDb.ts in its place.
import type { BestSellers, CatalogChanges, CatalogRow } from "@shared/catalog/types";

export interface StoredCatalog {
  // null: kept before the server said it.
  databaseId: string | null;
  version: number;
  rows: CatalogRow[];
  // RF-VE-14; missing in a copy kept before they existed.
  bestSellers?: BestSellers | undefined;
}

// What the finders have before the copy is read: nothing on a device (mocks mode: the invented products).
export const firstRows: CatalogRow[] = [];

const NAME = "ferrebress-catalog";

const openDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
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
  const [databaseId, version, bestSellers, rows] = await Promise.all([
    resultOf<unknown>(transaction.objectStore("meta").get("databaseId")),
    resultOf<unknown>(transaction.objectStore("meta").get("version")),
    resultOf<BestSellers | undefined>(transaction.objectStore("meta").get("bestSellers")),
    resultOf<CatalogRow[]>(transaction.objectStore("rows").getAll()),
  ]);
  if (typeof version !== "number") return null;
  return { databaseId: typeof databaseId === "string" ? databaseId : null, version, rows, bestSellers };
};

// Only what changed is written; the whole catalog replaces what was kept.
export const writeCatalog = async (
  { databaseId, version, rows, deletedIds, bestSellers }: CatalogChanges,
  isFull: boolean,
): Promise<void> => {
  const transaction = (await db()).transaction(["rows", "meta"], "readwrite");
  const kept = transaction.objectStore("rows");
  if (isFull) kept.clear();
  for (const row of rows) kept.put(row);
  for (const id of deletedIds) kept.delete(id);
  transaction.objectStore("meta").put(databaseId, "databaseId");
  transaction.objectStore("meta").put(version, "version");
  if (bestSellers) transaction.objectStore("meta").put(bestSellers, "bestSellers");
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("indexedDB"));
  });
};

// RNF-29: the copy holds costs and stock, so it does not outlive the session. The open connection is closed first:
// it would hold the deletion back. Without storage there is nothing to delete.
export const deleteCatalog = async (): Promise<void> => {
  const was = opened;
  opened = null;
  (await was?.catch(() => null))?.close();
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(NAME);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
};

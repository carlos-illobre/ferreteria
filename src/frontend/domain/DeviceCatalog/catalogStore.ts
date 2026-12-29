// ADR-0029 §1: the device's copy of the catalog, in IndexedDB: the rows by id, the version they are at and
// the database they come from (§4); and the same rows in one piece, which is read faster (catalogPack).
import type { BestSellers, CatalogChanges, CatalogRow } from "@shared/catalog/types";
import { type PackKept, dropPack, packOf, noteChanges, readPack, resultOf, writePack } from "./catalogPack";
import { mergeRows } from "./mergeRows";

export interface StoredCatalog {
  // null: kept before the server said it.
  databaseId: string | null;
  version: number;
  rows: CatalogRow[];
  // RF-VE-14; missing in a copy kept before they existed.
  bestSellers?: BestSellers | undefined;
}

const NAME = "ferrebress-catalog";

const openDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("rows", { keyPath: "id" });
      request.result.createObjectStore("meta");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error as DOMException);
  });

let opened: Promise<IDBDatabase> | null = null;
const db = (): Promise<IDBDatabase> => (opened ??= openDb());

// The rows as they are stored, while the piece they are read from (catalogPack) has to be made: the next write, once the
// server has answered and the finders are in use, makes it.
let toPack: CatalogRow[] | null = null;

const readRows = async (transaction: IDBTransaction, kept: PackKept): Promise<CatalogRow[]> => {
  const packed = await readPack(transaction, kept);
  const rows = packed?.rows ?? (await resultOf<CatalogRow[]>(transaction.objectStore("rows").getAll()));
  toPack = packed && !packed.isOld ? null : rows;
  return rows;
};

// null: nothing kept yet (the first time, or the device's storage was cleared).
export const readCatalog = async (): Promise<StoredCatalog | null> => {
  const transaction = (await db()).transaction(["rows", "meta"], "readonly");
  const kept = await packOf(transaction);
  const { databaseId, version } = kept.mark;
  if (typeof version !== "number") return null;
  const rows = await readRows(transaction, kept);
  return {
    databaseId: typeof databaseId === "string" ? databaseId : null,
    version,
    rows,
    bestSellers: kept.bestSellers,
  };
};

const putChanges = (
  transaction: IDBTransaction,
  { databaseId, version, rows, deletedIds, bestSellers }: CatalogChanges,
  isFull: boolean,
): void => {
  const kept = transaction.objectStore("rows");
  const meta = transaction.objectStore("meta");
  if (isFull) kept.clear();
  for (const row of rows) kept.put(row);
  for (const id of deletedIds) kept.delete(id);
  meta.put(databaseId, "databaseId");
  meta.put(version, "version");
  if (bestSellers) meta.put(bestSellers, "bestSellers");
};

// Only what changed is written; the whole catalog replaces what was kept.
export const writeCatalog = async (changes: CatalogChanges, isFull: boolean): Promise<void> => {
  const { databaseId, version, rows, deletedIds } = changes;
  const stored = isFull ? rows : toPack && mergeRows(toPack, changes);
  toPack = stored;
  const open = await db();
  const transaction = open.transaction(["rows", "meta"], "readwrite");
  const done = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error as DOMException);
  });
  const ids = [...rows.map(({ id }) => id), ...deletedIds];
  const noted = isFull ? dropPack(transaction) : noteChanges(transaction, changes, ids);
  await Promise.all([done, noted.then(() => putChanges(transaction, changes, isFull))]);
  if (!stored) return;
  toPack = null;
  await writePack(open, { databaseId, version }, stored);
};

// RNF-29: the copy holds costs and stock, so it does not outlive the session. The open connection is closed first:
// it would hold the deletion back. Without storage there is nothing to delete.
export const deleteCatalog = async (): Promise<void> => {
  const was = opened;
  opened = toPack = null;
  (await was?.catch(() => null))?.close();
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(NAME);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
};

// ADR-0029 §1: the rows once more, all together in one gzipped piece: the browser takes ten times longer to hand over
// thousands of rows one by one. The rows by id stay the truth: the piece carries the version it goes with and the ids
// that changed after it was made, and it is of no use with any other version (written by a page that knows nothing of
// it, or half made). It lives in the same database, so it goes with it (RNF-29).
import type { BestSellers, CatalogRow } from "@shared/catalog/types";
import { mergeRows } from "./mergeRows";

// Of which catalog: the database and its version.
export interface CatalogMark {
  databaseId: unknown;
  version: unknown;
}
interface PackState extends CatalogMark {
  // The rows to read by id over the piece: changed, added or gone since.
  changedIds: string[];
}

// From here on the piece is made again when the page opens, and past the second one all the rows are read instead.
const FEW = 100;
const MANY = 1000;

export const resultOf = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error as DOMException);
  });

export interface KeptMeta {
  mark: CatalogMark;
  bestSellers: BestSellers | undefined;
  // null: the piece does not go with the rows kept.
  state: PackState | null;
}

const isSame = (a: CatalogMark, b: CatalogMark): boolean =>
  a.databaseId === b.databaseId && a.version === b.version;

export const metaOf = async (transaction: IDBTransaction): Promise<KeptMeta> => {
  const meta = transaction.objectStore("meta");
  const [databaseId, version, bestSellers, state] = await Promise.all([
    resultOf<unknown>(meta.get("databaseId")),
    resultOf<unknown>(meta.get("version")),
    resultOf<BestSellers | undefined>(meta.get("bestSellers")),
    resultOf<PackState | undefined>(meta.get("packState")),
  ]);
  const mark = { databaseId, version };
  return { mark, bestSellers, state: state && isSame(state, mark) ? state : null };
};

export interface PackKept extends KeptMeta {
  pack: ArrayBuffer;
}

// All asked for at once: each answer waits its turn among all a page does while it opens.
export const packOf = async (transaction: IDBTransaction): Promise<PackKept> => {
  const [meta, pack] = await Promise.all([
    metaOf(transaction),
    resultOf<ArrayBuffer>(transaction.objectStore("meta").get("pack")),
  ]);
  return { ...meta, pack };
};

const through = (
  data: BlobPart,
  how: ReadableWritablePair<Uint8Array<ArrayBuffer>, BufferSource>,
): Response => new Response(new Blob([data]).stream().pipeThrough(how));

export interface PackedRows {
  rows: CatalogRow[];
  // Whether it is time to make the piece again.
  isOld: boolean;
}

// null: no piece to use; the rows are read one by one.
export const readPack = async (
  transaction: IDBTransaction,
  { state, pack }: PackKept,
): Promise<PackedRows | null> => {
  if (!state) return null;
  const { changedIds } = state;
  const kept = transaction.objectStore("rows");
  const changed = await Promise.all(changedIds.map((id) => resultOf<CatalogRow | undefined>(kept.get(id))));
  const rows = (await through(pack, new DecompressionStream("gzip")).json()) as CatalogRow[];
  const found = changed.filter((row) => row !== undefined);
  const deletedIds = changedIds.filter((_, place) => !changed[place]);
  return { rows: mergeRows(rows, { rows: found, deletedIds }), isOld: changedIds.length > FEW };
};

export const dropPack = async (transaction: IDBTransaction): Promise<void> => {
  transaction.objectStore("meta").delete("packState");
};

// In the transaction that writes the changes, before their version is.
export const noteChanges = async (
  transaction: IDBTransaction,
  next: CatalogMark,
  ids: string[],
): Promise<void> => {
  const { state } = await metaOf(transaction);
  if (!state) return;
  const changedIds = [...new Set([...state.changedIds, ...ids])];
  const { databaseId, version } = next;
  if (changedIds.length > MANY) return dropPack(transaction);
  transaction.objectStore("meta").put({ databaseId, version, changedIds }, "packState");
};

// Not kept if the catalog moved on meanwhile, nor if the session ended (the connection is closed: it throws).
export const writePack = async (db: IDBDatabase, mark: CatalogMark, rows: CatalogRow[]): Promise<void> => {
  const pack = await through(JSON.stringify(rows), new CompressionStream("gzip")).arrayBuffer();
  const transaction = db.transaction("meta", "readwrite");
  if (!isSame((await metaOf(transaction)).mark, mark)) return;
  const meta = transaction.objectStore("meta");
  meta.put(pack, "pack");
  meta.put({ ...mark, changedIds: [] }, "packState");
};

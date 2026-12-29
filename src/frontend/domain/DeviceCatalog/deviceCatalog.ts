// ADR-0029 §2–4, RF-LP-19: the catalog the device keeps and how it catches up: the first time it downloads it
// all, showing how much came (CatalogPrep); after that, only what changed since its version. A sync asked for
// while one runs runs once more after it. Never in the background (RNF-14): only screens with a finder ask. Only
// for an account that may read it (catalogReaders), and never another account's copy (ADR-0047 §3, RNF-29).
import { computed, signal } from "@preact/signals";
import type { BestSellers, CatalogChanges, CatalogRow } from "@shared/catalog/types";
import type { CatalogPrep } from "../ProductFinder/catalogPrep";
import { getChanges, getFull, whenOnline } from "./catalogApi";
import { deleteCatalog, firstRows, readCatalog, writeCatalog } from "./catalogDb";
import { mergeRows } from "./mergeRows";

export const deviceRows = signal<CatalogRow[]>(firstRows);
// RF-VE-14, ADR-0029 §8: the best sellers kept with it, and the place of each one, for the finders.
const noSellers: BestSellers = { mark: "", ids: [] };
const bestSellers = signal(noSellers);
export const salesRanks = computed(() => new Map(bestSellers.value.ids.map((id, place) => [id, place])));
// While the first download lasts; null once the rows are in.
export const catalogPrep = signal<CatalogPrep | null>(null);
// Whether the rows are this account's catalog (a kept copy read, or a download ended): until then a code found in
// none of them may still be in it (RF-VE-10 waits). Mocks mode starts with the invented catalog in.
const isFirstReady = firstRows.length > 0;
export const isCatalogReady = signal(isFirstReady);

// null: the kept copy was not read yet; 0: there is none.
let version: number | null = null;
// The database the rows kept come from (ADR-0029 §4); null when the copy does not say it.
let databaseId: string | null = null;
let running: Promise<void> | null = null;
let isAsked = false;
// Whether the signed-in account may read the catalog: null until app/session.ts knows who is in. A sync asked for
// before that, or without the permission, waits for it (the server would refuse it).
let isReader: boolean | null = null;
let waiting: (() => void) | null = null;
let waited: Promise<void> | null = null;

// Missing: they are still the ones it has.
const keepSellers = (sellers: BestSellers | undefined): void => {
  if (sellers) bestSellers.value = sellers;
};

const readKept = async (): Promise<number> => {
  const kept = await readCatalog().catch(() => null);
  if (!kept) return 0;
  [deviceRows.value, isCatalogReady.value] = [kept.rows, true];
  databaseId = kept.databaseId;
  keepSellers(kept.bestSellers);
  return kept.version;
};

// Without storage (private mode, full disk) the rows last only while the app is open.
const keep = (changes: CatalogChanges, isFull: boolean): void => {
  deviceRows.value = isFull ? changes.rows : mergeRows(deviceRows.value, changes);
  isCatalogReady.value = true;
  keepSellers(changes.bestSellers);
  ({ version, databaseId } = changes);
  void writeCatalog(changes, isFull).catch(() => undefined);
};

const download = async (): Promise<void> => {
  catalogPrep.value = { percent: 0, isStopped: false };
  try {
    const full = await getFull((percent) => (catalogPrep.value = { percent, isStopped: false }));
    keep({ ...full, deletedIds: [] }, true);
    catalogPrep.value = null;
  } catch {
    catalogPrep.value = { percent: catalogPrep.value?.percent ?? 0, isStopped: true };
    whenOnline(() => void syncCatalog());
  }
};

// A server on another database (a backup restored: its version says nothing, it may be ahead or behind) or behind the
// device's version cannot say what changed: the device downloads it all again.
const isOtherDatabase = (changes: CatalogChanges, since: number): boolean =>
  changes.databaseId !== databaseId || changes.version < since;

// A failed update waits for the next one (another screen, «el catálogo cambió», reopening).
const update = async (since: number): Promise<void> => {
  const changes = await getChanges(since, bestSellers.value.mark).catch(() => null);
  if (changes && isOtherDatabase(changes, since)) await download();
  else if (changes) keep(changes, false);
};

const run = async (): Promise<void> => {
  version ??= await readKept();
  await (version === 0 ? download() : update(version));
};

export const syncCatalog = (): Promise<void> => {
  if (!isReader) return (waited ??= new Promise((resolve) => (waiting = resolve)));
  if (running) {
    isAsked = true;
    return running;
  }
  running = run().finally(() => {
    running = null;
    if (isAsked) {
      isAsked = false;
      void syncCatalog();
    }
  });
  return running;
};

// RNF-29 «Salir»: the device forgets its copy of the catalog once any sync running has ended (it would write it
// back), and asks for nothing more until it is known who is in. The rows on screen stay until Ingreso opens; the next
// session downloads it all again (ADR-0029 §4).
export const forgetCatalog = async (): Promise<void> => {
  isReader = null;
  while (running) await running;
  version = null;
  await deleteCatalog().catch(() => undefined);
};

// app/session.ts, once the account loads and whenever it or its permissions change: a copy the account may not read,
// or the one of whoever was in before, goes, the rows on screen too, before any sync of this account runs; then the
// syncs that waited run.
export const catalogReader = async (isAllowed: boolean, isOther: boolean): Promise<void> => {
  isReader = false;
  if (!isAllowed || isOther) {
    await forgetCatalog();
    [deviceRows.value, isCatalogReady.value, bestSellers.value] = [firstRows, isFirstReady, noSellers];
  }
  isReader = isAllowed;
  const resolve = waiting;
  if (!isAllowed || !resolve) return;
  waiting = waited = null;
  void syncCatalog().then(resolve);
};

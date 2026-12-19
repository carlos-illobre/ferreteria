// ADR-0029 §2–4, RF-LP-19: the catalog the device keeps and how it catches up: the first time it downloads it
// all, showing how much came (CatalogPrep); after that, only what changed since its version. A sync asked for
// while one runs runs once more after it. Never in the background (RNF-14): only screens with a finder ask.
import { signal } from "@preact/signals";
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";
import type { CatalogPrep } from "../ProductFinder/catalogPrep";
import { getChanges, getFull, whenOnline } from "./catalogApi";
import { deleteCatalog, firstRows, readCatalog, writeCatalog } from "./catalogDb";
import { mergeRows } from "./mergeRows";

export const deviceRows = signal<CatalogRow[]>(firstRows);
// While the first download lasts; null once the rows are in.
export const catalogPrep = signal<CatalogPrep | null>(null);

// null: the kept copy was not read yet; 0: there is none.
let version: number | null = null;
let running: Promise<void> | null = null;
let isAsked = false;

const readKept = async (): Promise<number> => {
  const kept = await readCatalog().catch(() => null);
  if (kept) deviceRows.value = kept.rows;
  return kept?.version ?? 0;
};

// Without storage (private mode, full disk) the rows last only while the app is open.
const keep = (changes: CatalogChanges, isFull: boolean): void => {
  deviceRows.value = isFull ? changes.rows : mergeRows(deviceRows.value, changes);
  version = changes.version;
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

// A failed update waits for the next one (another screen, «el catálogo cambió», reopening). A server behind the
// device's version (its database was replaced) cannot say what changed: the device downloads it all again.
const update = async (since: number): Promise<void> => {
  const changes = await getChanges(since).catch(() => null);
  if (changes && changes.version < since) await download();
  else if (changes) keep(changes, false);
};

const run = async (): Promise<void> => {
  version ??= await readKept();
  await (version === 0 ? download() : update(version));
};

export const syncCatalog = (): Promise<void> => {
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
// back). The rows on screen stay until Ingreso opens; the next session downloads it all again (ADR-0029 §4).
export const forgetCatalog = async (): Promise<void> => {
  while (running) await running;
  version = null;
  await deleteCatalog().catch(() => undefined);
};

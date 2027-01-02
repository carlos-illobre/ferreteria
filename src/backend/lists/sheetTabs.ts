// RF-VP-03 RF-LP-23, ADR-0059 §3: a supplier's file as it is seen. Two requests of the same one at once share the reading, and the last one
// read is kept a while: looking at a product's row after another must not read the whole file again.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely, Selectable } from "kysely";
import { sheetView, type SheetViewTab } from "@backend/app/sheetView";
import type { Database } from "@backend/db/schema";

export type SheetFile = Pick<Selectable<Database["supplier_sheet"]>, "file_hash" | "file_kind">;

// A file's name is the hash of what it has: what was read of it goes on being so.
const keptMs = 10 * 60_000;
const readings = new Map<string, Promise<SheetViewTab[]>>();
let last: { path: string; timer: NodeJS.Timeout } | null = null;

const forget = (path: string): void => {
  readings.delete(path);
  if (last?.path === path) last = null;
};

const keep = (path: string): void => {
  if (last) {
    clearTimeout(last.timer);
    if (last.path !== path) readings.delete(last.path);
  }
  last = { path, timer: setTimeout(() => forget(path), keptMs).unref() };
};

const pathOf = (filesDir: string, { file_hash, file_kind }: SheetFile): string =>
  join(filesDir, `${file_hash}.${file_kind}`);

// RF-CF-07: a sheet whose file was missing at start has none.
export const hasSheetFile = (filesDir: string, file: SheetFile): boolean =>
  file.file_hash !== null && existsSync(pathOf(filesDir, file));

export const sheetTabs = (filesDir: string, file: SheetFile): Promise<SheetViewTab[]> => {
  const path = pathOf(filesDir, file);
  const known = readings.get(path);
  const reading = known ?? readFile(path).then((bytes) => sheetView(bytes, file.file_kind));
  if (!known) {
    readings.set(path, reading);
    reading.catch(() => forget(path));
  }
  keep(path);
  return reading;
};

// The product of each code of a supplier.
export const codesOfSupplier = async (
  db: Kysely<Database>,
  supplierId: string | null,
): Promise<Map<string, string>> => {
  if (supplierId === null) return new Map();
  const products = await db
    .selectFrom("product")
    .select(["id", "code"])
    .where("supplier_id", "=", supplierId)
    .where("code", "is not", null)
    .$narrowType<{ code: string }>()
    .execute();
  return new Map(products.map(({ id, code }) => [code, id]));
};

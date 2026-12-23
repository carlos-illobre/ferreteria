// RF-CF-07, ADR-0048 §4: a database restored on a new machine comes without its files, so at start every row that
// names a file not on disk is left without it, as if it never had one: a product without its photo and thumbnail
// (its catalog version goes up, so the devices drop the old address), a customer without its logo, a report of
// Sugerencias without that capture, a reading that waited to be confirmed discarded (its photo is lost), and a sheet
// not imported (pending or rejected) discarded with its anomaly closed (the prices of the last sheet imported stay),
// a sheet in force kept without its file (its row and its prices stay; Planillas has nothing to download), and an
// example for the AI test discarded (Anomalías then shows the ones left, RF-GE-10). With every file there,
// nothing changes.
import { readdir } from "node:fs/promises";
import type { Transaction } from "kysely";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import type { StartContext } from "@backend/app/featureModules";
import type { Database } from "@backend/db/schema";
import { examplesDir } from "@backend/reading/examplePhoto";

type Trx = Transaction<Database>;

// Within SQLite's limit of bound values.
const partSize = 500;

// Every image some row names (`<hash>.webp`, ADR-0026 §6) whose file is not on disk.
const missingImages = async (trx: Trx, present: Set<string>): Promise<string[]> => {
  const named = await Promise.all([
    trx.selectFrom("product").select("photo_hash as hash").where("photo_hash", "is not", null).execute(),
    trx.selectFrom("product").select("thumb_hash as hash").where("thumb_hash", "is not", null).execute(),
    trx.selectFrom("customer").select("logo_hash as hash").where("logo_hash", "is not", null).execute(),
    trx.selectFrom("feedback_shot").select("file_hash as hash").execute(),
    trx.selectFrom("ai_reading").select("file_hash as hash").where("file_hash", "is not", null).execute(),
  ]);
  const hashes = new Set(named.flat().map(({ hash }) => hash as string));
  return [...hashes].filter((hash) => !present.has(`${hash}.webp`));
};

// A product's photo and thumbnail are saved together (RF-IN-11): without either it has no photo.
const dropProductPhotos = async (trx: Trx, part: string[]): Promise<void> => {
  const products = await trx
    .selectFrom("product")
    .select("id")
    .where((eb) => eb.or([eb("photo_hash", "in", part), eb("thumb_hash", "in", part)]))
    .execute();
  const ids = products.map(({ id }) => id);
  if (ids.length === 0) return;
  await trx
    .updateTable("product")
    .set({ photo_hash: null, thumb_hash: null })
    .where("id", "in", ids)
    .execute();
  await bumpCatalogVersion(trx, ids);
};

const dropImages = async (trx: Trx, part: string[]): Promise<void> => {
  await dropProductPhotos(trx, part);
  await trx.updateTable("customer").set({ logo_hash: null }).where("logo_hash", "in", part).execute();
  await trx.deleteFrom("feedback_shot").where("file_hash", "in", part).execute();
  await trx.updateTable("ai_reading").set({ file_hash: null }).where("file_hash", "in", part).execute();
};

// A sheet in force keeps its row, and with it its prices (RF-LP-18): only its file goes. One no parser imported
// (RF-LP-04) leaves Planillas and its anomaly closes, as one that can no longer be read.
const dropSheets = async (trx: Trx, present: Set<string>, now: Date): Promise<number> => {
  const sheets = await trx
    .selectFrom("supplier_sheet")
    .select(["id", "file_hash", "file_kind", "state"])
    .where("file_hash", "is not", null)
    .execute();
  const missing = sheets.filter(({ file_hash, file_kind }) => !present.has(`${file_hash}.${file_kind}`));
  for (const { id, state } of missing) {
    if (state === "current") {
      await trx.updateTable("supplier_sheet").set({ file_hash: null }).where("id", "=", id).execute();
      continue;
    }
    await trx.deleteFrom("supplier_sheet").where("id", "=", id).execute();
    const type = state === "pending" ? "sheetWithoutParser" : "sheetTwoParsers";
    await closeAnomaly(trx, { type, key: id, now });
  }
  return missing.length;
};

// The examples' photos live in their own folder, named by the example's id; with none kept, it may not exist.
const dropExamples = async (trx: Trx, filesDir: string): Promise<number> => {
  const present = new Set(await readdir(examplesDir(filesDir)).catch((): string[] => []));
  const examples = await trx.selectFrom("ai_example").select("id").execute();
  const missing = examples.map(({ id }) => id).filter((id) => !present.has(`${id}.webp`));
  for (let at = 0; at < missing.length; at += partSize)
    await trx
      .deleteFrom("ai_example")
      .where("id", "in", missing.slice(at, at + partSize))
      .execute();
  return missing.length;
};

const dropMissing = async (trx: Trx, { filesDir, clock }: StartContext): Promise<number> => {
  const present = new Set(await readdir(filesDir));
  const images = await missingImages(trx, present);
  for (let at = 0; at < images.length; at += partSize) await dropImages(trx, images.slice(at, at + partSize));
  const sheets = await dropSheets(trx, present, clock());
  return images.length + sheets + (await dropExamples(trx, filesDir));
};

export const missingFiles = async (start: StartContext): Promise<void> => {
  const missing = await start.db.transaction().execute((trx) => dropMissing(trx, start));
  if (missing > 0)
    console.log(`Archivos que faltan: ${String(missing)}; lo que los nombraba quedó sin ellos.`);
};

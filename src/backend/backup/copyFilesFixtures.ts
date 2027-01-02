// Tests only (RF-CF-32): two invented Google Drives and a server with a product's photo and a supplier's sheet, both invented, with every
// kind of file chosen to go with the copies.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { commonIds } from "@backend/db/seed/commonIds";
import { seed } from "@backend/db/seed/common";
import { backupFileKinds, fileKindSettings } from "@shared/backup/backupFileKinds";
import type { CopyBench } from "./copyFixtures";
import { startCopy, type StartedCopy } from "./runCopy";
import { technicalTables } from "./tableKinds";
import { twoDrives, type TwoDrives } from "./severalDrivesFixtures";

export const product = commonIds.products.tape;

export const fileOf = (bench: CopyBench, text: string, kind = "webp"): string => {
  const hash = createHash("sha256").update(text).digest("hex");
  writeFileSync(join(bench.context.filesDir, `${hash}.${kind}`), text);
  return hash;
};

export const choose = async (bench: CopyBench, isOn: 0 | 1 = 1): Promise<void> => {
  for (const kind of backupFileKinds) {
    const row = { value_e4: isOn * 10_000, updated_at: "2026-12-16T15:00:00.000Z" };
    await bench.db
      .insertInto("param")
      .values({ id: fileKindSettings[kind], ...row })
      .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
      .execute();
  }
};

export const photo = async (bench: CopyBench, text: string | null): Promise<void> => {
  const hash = text === null ? null : fileOf(bench, text);
  await bench.db
    .updateTable("product")
    .set({ photo_hash: hash, thumb_hash: hash })
    .where("id", "=", product)
    .execute();
};

// supplierId: null, of nobody yet.
export const nameSheet = async (
  db: CopyBench["db"],
  file_hash: string,
  supplier_id: string | null = commonIds.suppliers.erpa,
): Promise<void> => {
  await db
    .insertInto("supplier_sheet")
    .values({
      ...{ id: "planilla", supplier_id, file_hash, file_kind: "csv", file_name: "lista.csv" },
      ...{ state: "current", parser_id: null, uploaded_at: "2026-12-16T15:00:00.000Z", imported_at: null },
      ...{ product_count: 1, offer_count: 0, is_with_vat: null, vat_source: null, parser_requested_at: null },
    })
    .execute();
};

export const filesWorld = async (): Promise<TwoDrives> => {
  const bench = await twoDrives();
  await seed(bench.db, new Date("2026-12-16T15:00:00.000Z"));
  await choose(bench);
  await photo(bench, "foto uno");
  await nameSheet(bench.db, fileOf(bench, "a,1", "csv"));
  return bench;
};
export const copyWithFiles = async (
  bench: CopyBench,
  at: string,
  request: "manual" | "frequent" = "frequent",
): Promise<string> => {
  bench.setNow(at);
  const started = (await startCopy(bench.context, request)) as Exclude<StartedCopy, string>;
  await started.files;
  return started.done;
};
export const sent = (drive: TwoDrives["drive"]): string[] => {
  const folder = [...drive.files.values()].find(({ name }) => name.endsWith("-archivos"))?.id ?? "";
  return [...drive.files.values()]
    .filter(({ parents, trashed }) => parents.includes(folder) && !trashed)
    .map(({ bytes }) => String(bytes))
    .sort();
};
export const left = async (bench: CopyBench): Promise<[number | null, string | null][]> =>
  (
    await bench.db
      .selectFrom("backup_drive_space")
      .select(["slot", "files_pending", "files_reason"])
      .orderBy("slot")
      .execute()
  ).map(({ files_pending, files_reason }) => [files_pending, files_reason]);

// What happens when the files of a copy are on their way: meanwhile runs once, with the first call for their folder held.
export const whileSending = async (meanwhile: (bench: TwoDrives) => Promise<unknown>): Promise<TwoDrives> => {
  const bench = await filesWorld();
  const { fetch } = bench.context.google;
  let isHeld = false;
  bench.context.google.fetch = async (input, init) => {
    if (!isHeld && String(input).includes("-archivos")) {
      isHeld = true;
      await meanwhile(bench);
    }
    return fetch(input, init);
  };
  await copyWithFiles(bench, "2026-12-16T15:00:00.000Z");
  return bench;
};

// Every copy made so far, taken out by the retention.
export const copiesGone = async (bench: TwoDrives): Promise<void> => {
  const trashed_at = "2026-12-16T16:00:00.000Z";
  await bench.db.updateTable("backup_run").set({ trashed_at }).execute();
  await bench.db.updateTable("backup_drive_copy").set({ trashed_at }).execute();
  for (const file of [...bench.copies(), ...bench.secondCopies()]) file.trashed = true;
};

// What a restore leaves: the copies' tables of this server, empty.
export const forgetCopies = async ({ db }: CopyBench): Promise<void> => {
  for (const table of technicalTables.filter((name) => name.startsWith("backup_")))
    await db.deleteFrom(table as "backup_run").execute();
};

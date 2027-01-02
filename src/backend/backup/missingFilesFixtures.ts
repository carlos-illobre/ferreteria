// Tests only (RF-CF-07, ADR-0048 §4): a database that came to a machine without some of its files, as the start
// task of the backups finds it: the rows that name files (app/fileOwnerFixtures) and the files taken away.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  nameAsLogo,
  nameAsReading,
  nameAsShot,
  nameAsSheet,
  storeFile,
} from "@backend/app/fileOwnerFixtures";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { examplePhoto, examplesDir } from "@backend/reading/examplePhoto";
import { onStart } from "./onStart";

// And what is left for once it listens.
export const started = async (app: TestApp): Promise<void> => {
  const clock = (): Date => new Date("2026-12-17T15:00:00.000Z");
  await (
    await onStart({ db: app.db, clock, filesDir: app.filesDir })
  )();
};

// The file of a row, gone: the database came to a machine without it.
export const lose = (app: TestApp, hash: string, kind = "webp"): void => {
  rmSync(join(app.filesDir, `${hash}.${kind}`));
};

export const tape = commonIds.products.tape;

export const namePhoto = async (app: TestApp): Promise<{ photo: string; thumb: string }> => {
  const [photo, thumb] = [storeFile(app, "webp"), storeFile(app, "webp")];
  await app.db
    .updateTable("product")
    .set({ photo_hash: photo, thumb_hash: thumb })
    .where("id", "=", tape)
    .execute();
  return { photo, thumb };
};

// A sheet no parser imported, with its anomaly open, as Planillas keeps it (RF-LP-04).
export const unreadSheet = async (app: TestApp, state: "pending" | "rejected"): Promise<string> => {
  const hash = storeFile(app, "csv");
  await nameAsSheet(app, hash);
  const sheetId = `sheet-${hash}`;
  await app.db
    .updateTable("supplier_sheet")
    .set({ state, supplier_id: null, imported_at: null })
    .where("id", "=", sheetId)
    .execute();
  const sheets = [{ name: "lista", rows: 2 }];
  const anomaly =
    state === "pending"
      ? { type: "sheetWithoutParser" as const, data: { sheetId, sheets } }
      : { type: "sheetTwoParsers" as const, data: { sheetId, sheets, parserIds: ["a", "b"] } };
  await openAnomaly(app.db, {
    ...anomaly,
    ...{ key: sheetId, subject: "lista.csv", originId: sheetId, userId: null, now: new Date() },
  });
  return hash;
};

export const openSheetAnomalies = (app: TestApp): Promise<{ type: string }[]> =>
  app.db.selectFrom("anomaly").select("type").where("closed_at", "is", null).execute();

// An example for the AI test already kept (RF-GE-10), with its photo in the examples' folder.
export const keptExample = async (app: TestApp, id: string): Promise<void> => {
  mkdirSync(examplesDir(app.filesDir), { recursive: true });
  writeFileSync(examplePhoto(app.filesDir, id), "RIFF\0\0\0\0WEBP");
  await app.db
    .insertInto("ai_example")
    .values({ id, kind: "receipt", answer: "{}", created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
};

// Every table that names a file, the prices and the catalog counter.
export const snapshot = (app: TestApp): Promise<unknown[][]> =>
  Promise.all(
    (
      [
        "product",
        "customer",
        "feedback_shot",
        "ai_reading",
        "ai_example",
        "supplier_sheet",
        "list_price_change",
        "anomaly",
        "counter",
      ] as const
    ).map((table) => app.db.selectFrom(table).selectAll().execute()),
  );

export const everyKind = async (app: TestApp): Promise<string[]> => {
  const { photo, thumb } = await namePhoto(app);
  const [logo, shot, reading] = [storeFile(app, "webp"), storeFile(app, "webp"), storeFile(app, "webp")];
  await nameAsLogo(app, logo);
  await nameAsShot(app, shot);
  await nameAsReading(app, reading, "deliveryNote");
  const sheet = await unreadSheet(app, "pending");
  const current = storeFile(app, "csv");
  await nameAsSheet(app, current);
  await keptExample(app, "example-1");
  return [photo, thumb, logo, shot, reading, sheet, current];
};

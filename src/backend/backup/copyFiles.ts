// RF-CF-32, ADR-0048 §17: the files a database names, of the kinds chosen: the database in a copy says by itself which ones it needs.
// Each is named by the hash of what it has (ADR-0026 §6), so one never changes.
import { stat } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely } from "kysely";
import type { BackupFileKind } from "@shared/backup/backupFileKinds";
import type { Database } from "@backend/db/schema";

const image = (hash: string | null): string[] => (hash === null ? [] : [`${hash}.webp`]);

const namesIn: Record<BackupFileKind, (db: Kysely<Database>) => Promise<string[]>> = {
  photos: async (db) => {
    const products = await db.selectFrom("product").select(["photo_hash", "thumb_hash"]).execute();
    const customers = await db.selectFrom("customer").select("logo_hash").execute();
    return [
      ...products.flatMap(({ photo_hash, thumb_hash }) => [...image(photo_hash), ...image(thumb_hash)]),
      ...customers.flatMap(({ logo_hash }) => image(logo_hash)),
    ];
  },
  documents: async (db) =>
    (await db.selectFrom("ai_reading").select("file_hash").execute()).flatMap(({ file_hash }) =>
      image(file_hash),
    ),
  sheets: async (db) =>
    (await db.selectFrom("supplier_sheet").select(["file_hash", "file_kind"]).execute()).flatMap(
      ({ file_hash, file_kind }) => (file_hash === null ? [] : [`${file_hash}.${file_kind}`]),
    ),
  captures: async (db) =>
    (await db.selectFrom("feedback_shot").select("file_hash").execute()).flatMap(({ file_hash }) =>
      image(file_hash),
    ),
};

export const filesNamed = async (
  db: Kysely<Database>,
  kinds: readonly BackupFileKind[],
): Promise<string[]> => {
  const names = new Set<string>();
  for (const kind of kinds) for (const name of await namesIn[kind](db)) names.add(name);
  return [...names];
};

// null: it is not on the disk.
export const fileSize = (filesDir: string, name: string): Promise<number | null> =>
  stat(join(filesDir, name)).then(
    ({ size }) => size,
    () => null,
  );

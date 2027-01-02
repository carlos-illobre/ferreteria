// RF-CF-32, RF-CF-12, ADR-0048 §17: the real sizes the estimate of the screen comes from: the last good copy, how much they grew in a month
// and what the files of each kind take on the server.
import type { Kysely } from "kysely";
import { backupFileKinds, type BackupFileKind } from "@shared/backup/backupFileKinds";
import { sumBy } from "@shared/arrays/sumBy";
import type { SpaceFacts } from "@shared/backup/estimateSpace";
import type { Database } from "@backend/db/schema";
import { filesNamed, fileSize } from "./copyFiles";
import { latestDate } from "./latestDate";

const dayMs = 86_400_000;
const monthDays = 30;
// With fewer days between the first and the last copy, what they grew says nothing of a year.
const leastDays = 14;

interface FullCopy {
  startedAt: string;
  sizeBytes: number;
}

const lastFull = (db: Kysely<Database>, now: Date): Promise<FullCopy | undefined> =>
  db
    .selectFrom("backup_run")
    .select(["started_at as startedAt", "size_bytes as sizeBytes"])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("base_name", "is", null)
    .where("started_at", "<=", latestDate(now))
    .orderBy("started_at", "desc")
    .$narrowType<FullCopy>()
    .executeTakeFirst();

// RF-CF-34: of the last ones: each takes what changed since its full one.
const incrementalSize = async (db: Kysely<Database>): Promise<number | null> => {
  const sizes = await db
    .selectFrom("backup_run")
    .select("size_bytes as bytes")
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("base_name", "is not", null)
    .orderBy("started_at", "desc")
    .limit(10)
    .$narrowType<{ bytes: number }>()
    .execute();
  return sizes.length === 0 ? null : Math.round(sumBy(sizes, ({ bytes }) => bytes) / sizes.length);
};

const growthOf = async (db: Kysely<Database>, last: FullCopy): Promise<number | null> => {
  const first = await db
    .selectFrom("backup_run")
    .select(["started_at as startedAt", "size_bytes as sizeBytes"])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("base_name", "is", null)
    .orderBy("started_at")
    .$narrowType<{ sizeBytes: number }>()
    .executeTakeFirstOrThrow();
  const days = (Date.parse(last.startedAt) - Date.parse(first.startedAt)) / dayMs;
  if (days < leastDays) return null;
  // One that shrank (old data deleted) does not say it will go on shrinking.
  return Math.max(0, Math.round(((last.sizeBytes - first.sizeBytes) / days) * monthDays));
};

const sizesOf = async (
  db: Kysely<Database>,
  filesDir: string,
  kind: BackupFileKind,
): Promise<{ count: number; bytes: number }> => {
  const sizes = await Promise.all((await filesNamed(db, [kind])).map((name) => fileSize(filesDir, name)));
  const there = sizes.filter((size) => size !== null);
  return { count: there.length, bytes: there.reduce((sum, size) => sum + size, 0) };
};

export const spaceFacts = async (
  db: Kysely<Database>,
  { filesDir, now }: { filesDir: string; now: Date },
): Promise<SpaceFacts> => {
  const last = await lastFull(db, now);
  const files = {} as SpaceFacts["files"];
  for (const kind of backupFileKinds) files[kind] = await sizesOf(db, filesDir, kind);
  return {
    copyBytes: last?.sizeBytes ?? null,
    incrementalBytes: await incrementalSize(db),
    monthlyGrowthBytes: last ? await growthOf(db, last) : null,
    files,
  };
};

// Whether a copy downloaded from Drive still serves (RF-CF-18, ADR-0048 §10 and §12): its .db.gz has the SHA-256 of
// its .json, decompressed it passes integrity_check and foreign_key_check, it has the last migration and the rows of
// each table its .json says, and today's migrations (the same as at start) bring it to today's schema. Used by the
// restore test, and by `probar` and the restore from the terminal (C14). The caller owns the file and deletes it.
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { isDeepStrictEqual } from "node:util";
import { createGunzip } from "node:zlib";
import type { Migration } from "kysely/migration";
import * as v from "valibot";
import type { BackupReason } from "@shared/backup/backupReasons";
import { snapshotFacts, type SnapshotFacts } from "@backend/db/backupSnapshot";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";

export type CopyCheckFailure = Extract<
  BackupReason,
  "testDownloadChanged" | "testDamaged" | "testRowsChanged" | "testNotUpToDate"
>;

// Only what the check reads of the .json sendCopy writes (ADR-0048 §4). Table names go to the query quoted, and
// still only as the schema names them.
const manifestSchema = v.object({
  sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  migration: v.pipe(v.string(), v.maxLength(200)),
  rows: v.pipe(
    v.record(
      v.pipe(v.string(), v.regex(/^[a-z][a-z0-9_]{0,62}$/)),
      v.pipe(v.number(), v.integer(), v.minValue(0)),
    ),
    v.check((rows) => Object.keys(rows).length <= 500),
  ),
});

type Manifest = v.InferOutput<typeof manifestSchema>;

export interface CheckedCopy {
  // The .db.gz and its .json, as Drive gave them.
  bytes: Buffer;
  manifest: Buffer;
  // A path that does not exist yet, where the copy is decompressed.
  file: string;
  migrations: Record<string, Migration>;
}

const manifestOf = (bytes: Buffer): Manifest | null => {
  try {
    const parsed = v.safeParse(manifestSchema, JSON.parse(String(bytes)));
    return parsed.success ? parsed.output : null;
  } catch {
    return null;
  }
};

// null: it does not decompress, it is not a database, it is not sound or it lacks a table of its .json.
const factsOf = async (copy: CheckedCopy, manifest: Manifest): Promise<SnapshotFacts | null> => {
  try {
    await pipeline(Readable.from([copy.bytes]), createGunzip(), createWriteStream(copy.file));
    return await snapshotFacts(copy.file, Object.keys(manifest.rows));
  } catch {
    return null;
  }
};

const upToDate = async ({ file, migrations }: CheckedCopy): Promise<CopyCheckFailure | null> => {
  const restored = openDatabase(file);
  try {
    await migrate(restored, migrations);
    return null;
  } catch (error) {
    console.error("A restore test could not bring a copy up to date:", error);
    return "testNotUpToDate";
  } finally {
    await restored.destroy();
  }
};

// null: the copy serves.
export const checkCopy = async (copy: CheckedCopy): Promise<CopyCheckFailure | null> => {
  const manifest = manifestOf(copy.manifest);
  if (!manifest) return "testDamaged";
  if (createHash("sha256").update(copy.bytes).digest("hex") !== manifest.sha256) return "testDownloadChanged";
  const facts = await factsOf(copy, manifest);
  if (!facts) return "testDamaged";
  // A migration other than the .json's is also what it had when it was copied.
  const expected: SnapshotFacts = { migration: manifest.migration, rows: manifest.rows };
  if (!isDeepStrictEqual(facts, expected)) return "testRowsChanged";
  return upToDate(copy);
};

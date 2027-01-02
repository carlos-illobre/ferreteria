// Whether a copy downloaded from Drive still serves (RF-CF-18, ADR-0048 §10 and §12): its .json says this app and
// environment (§2) before anything is decompressed; its .db.gz has the SHA-256 of its .json and, when this server
// made it, the one backup_run keeps (the .json is as easy to change in Drive as the copy); it decompresses to no more
// than its .json's size, itself capped (securityLimits.restoreDatabaseBytes, so it cannot fill the disk); it passes
// integrity_check and foreign_key_check, it has the last migration and the rows of each table its .json says, and
// today's migrations (the same as at start) bring it to today's schema. Used by the restore test, and by `probar`
// and the restore from the terminal (C14); `bajar` checks only what comes before decompressing. The caller owns the
// file and deletes it.
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { isDeepStrictEqual } from "node:util";
import { createGunzip } from "node:zlib";
import type { Migration } from "kysely/migration";
import * as v from "valibot";
import type { BackupReason } from "@shared/backup/backupReasons";
import { backupFileKinds, type BackupFileKind } from "@shared/backup/backupFileKinds";
import { snapshotFacts, type SnapshotFacts } from "@backend/db/backupSnapshot";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import type { CopyTarget } from "./copyTarget";

// otherTarget: its .json says another app or environment.
export type CopyCheckFailure =
  | Extract<BackupReason, "testDownloadChanged" | "testDamaged" | "testRowsChanged" | "testNotUpToDate">
  | "otherTarget";

// Only what the check reads of the .json sendCopy writes (ADR-0048 §4). Table names go to the query quoted, and
// still only as the schema names them.
const manifestSchema = v.object({
  format: v.literal(1),
  app: v.pipe(v.string(), v.maxLength(100)),
  environment: v.pipe(v.string(), v.maxLength(100)),
  rawBytes: v.pipe(v.number(), v.integer(), v.minValue(1)),
  sha256: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
  migration: v.pipe(v.string(), v.maxLength(200)),
  // RF-CF-32: an older one has none.
  files: v.optional(v.array(v.picklist(backupFileKinds)), []),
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
  // The app and environment of this server.
  target: CopyTarget;
  // backup_run's SHA-256 of the .db.gz; null when this server has no record of the copy (a new machine).
  sha256: string | null;
  // The most bytes it may decompress to (securityLimits.restoreDatabaseBytes, passed by the host).
  maxBytes: number;
}

const manifestOf = (bytes: Buffer): Manifest | null => {
  try {
    const parsed = v.safeParse(manifestSchema, JSON.parse(String(bytes)));
    return parsed.success ? parsed.output : null;
  } catch {
    return null;
  }
};

// Fails the decompression once it passes the limit, so no more than that reaches the disk.
const capped = (limit: number): Transform => {
  let total = 0;
  return new Transform({
    transform(chunk: Buffer, _, done): void {
      total += chunk.length;
      done(total > limit ? new Error("The copy decompresses past its size.") : null, chunk);
    },
  });
};

// null: it does not decompress (or past its size), it is not a database, it is not sound or it lacks a table of its
// .json.
const factsOf = async (copy: CheckedCopy, manifest: Manifest): Promise<SnapshotFacts | null> => {
  const limit = Math.min(manifest.rawBytes, copy.maxBytes);
  try {
    await pipeline(Readable.from([copy.bytes]), createGunzip(), capped(limit), createWriteStream(copy.file));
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

const isOtherTarget = ({ target }: Pick<CheckedCopy, "target">, manifest: Manifest): boolean =>
  manifest.app !== target.app || manifest.environment !== target.environment;

const isChanged = (copy: Pick<CheckedCopy, "bytes" | "sha256">, manifest: Manifest): boolean => {
  const sha256 = createHash("sha256").update(copy.bytes).digest("hex");
  return sha256 !== manifest.sha256 || (copy.sha256 !== null && sha256 !== copy.sha256);
};

type DownloadedCopy = Pick<CheckedCopy, "bytes" | "manifest" | "target" | "sha256">;

// What is wrong before decompressing it.
const foreignOrChanged = (copy: DownloadedCopy, manifest: Manifest): CopyCheckFailure | null => {
  if (isOtherTarget(copy, manifest)) return "otherTarget";
  return isChanged(copy, manifest) ? "testDownloadChanged" : null;
};

// Its .json, or what is wrong before decompressing it.
const checkedManifest = (copy: DownloadedCopy): Manifest | CopyCheckFailure => {
  const manifest = manifestOf(copy.manifest);
  if (!manifest) return "testDamaged";
  return foreignOrChanged(copy, manifest) ?? manifest;
};

// What goes with it besides the database (RF-CF-32).
export const fileKindsOf = (manifest: Buffer): BackupFileKind[] => manifestOf(manifest)?.files ?? [];

// null: its .json is this app's and environment's and it came down as it was copied (`bajar`, ADR-0057 §5).
export const checkDownload = (copy: DownloadedCopy): CopyCheckFailure | null => {
  const manifest = checkedManifest(copy);
  return typeof manifest === "string" ? manifest : null;
};

// null: the copy serves.
export const checkCopy = async (copy: CheckedCopy): Promise<CopyCheckFailure | null> => {
  const manifest = checkedManifest(copy);
  if (typeof manifest === "string") return manifest;
  const facts = await factsOf(copy, manifest);
  if (!facts) return "testDamaged";
  // A migration other than the .json's is also what it had when it was copied.
  const expected: SnapshotFacts = { migration: manifest.migration, rows: manifest.rows };
  if (!isDeepStrictEqual(facts, expected)) return "testRowsChanged";
  return upToDate(copy);
};

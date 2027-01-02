// The copy on the server's side (RF-CF-06, RF-CF-09, ADR-0048 §4, §6 and §9.1–9.2): room to build it, the snapshot
// with only the business data, its SHA-256 («sin cambios» when it is the last good copy's, but for one made by
// hand), the checks and the .db.gz, compressed by parts from the file.
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { snapshotFacts, takeSnapshot, type SnapshotFacts } from "@backend/db/backupSnapshot";
import { auditHeadOf, type AuditHead } from "./auditHeadOf";
import { CopyFailure } from "./copyFailure";
import type { CopyRun } from "./copyRun";
import type { GoodCopy } from "./lastGoodCopy";
import { roomLack } from "./roomLack";
import { tableKinds, technicalTables } from "./tableKinds";

const tables = Object.keys(tableKinds);
export interface RawSnapshot {
  bytes: number;
  sha256: string;
}

export interface TakenSnapshot {
  file: string;
  raw: RawSnapshot;
  // The business data is the last good copy's: a scheduled one is not made again (§6).
  isUnchanged: boolean;
}

export interface PackedCopy {
  raw: RawSnapshot;
  facts: SnapshotFacts;
  audit: AuditHead;
  bytes: Buffer;
  sha256: string;
  // The full one it needs (packIncremental); null: it is a full one.
  base: { name: string; sha256: string } | null;
}

interface Preparing {
  settings: BackupSettingValues;
  last: GoodCopy | null;
}

const rawOf = async (file: string): Promise<RawSnapshot> => {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer);
  return { bytes: (await stat(file)).size, sha256: hash.digest("hex") };
};

const isSkipped = (run: CopyRun, { settings, last }: Preparing, raw: RawSnapshot): boolean =>
  run.kind !== "manual" && settings.backupSkipUnchanged === 1 && last?.rawSha256 === raw.sha256;

const snapshotOf = async (run: CopyRun, settings: BackupSettingValues): Promise<string> => {
  const room = await roomLack(run, settings);
  if (room) throw new CopyFailure("noSpace", room);
  await rm(run.work, { recursive: true, force: true });
  await mkdir(run.work, { recursive: true });
  const file = join(run.work, "snapshot.db");
  await takeSnapshot(run.db, { file, technicalTables });
  return file;
};

export const takeCopySnapshot = async (run: CopyRun, preparing: Preparing): Promise<TakenSnapshot> => {
  const file = await snapshotOf(run, preparing.settings);
  const raw = await rawOf(file);
  // Kept before anything else can fail: a failed copy that had changes counts toward «cambios sin copiar».
  await run.db
    .updateTable("backup_run")
    .set({ raw_bytes: raw.bytes, raw_sha256: raw.sha256 })
    .where("id", "=", run.runId)
    .execute();
  return { file, raw, isUnchanged: isSkipped(run, preparing, raw) };
};

// What its .json says of it, once it passed the checks.
export const checkedFacts = async (file: string): Promise<SnapshotFacts> => {
  const facts = await snapshotFacts(file, tables);
  if (!facts) throw new CopyFailure("badDatabase");
  return facts;
};

// The checks and the .db.gz.
export const packCopy = async ({ file, raw }: TakenSnapshot): Promise<PackedCopy> => {
  const facts = await checkedFacts(file);
  const audit = await auditHeadOf(file);
  await pipeline(createReadStream(file), createGzip(), createWriteStream(`${file}.gz`));
  // Drive's upload (C7) takes the whole copy in memory: enough for today's size. Before copies near ~100 MB, upload
  // by parts from the file instead.
  const bytes = await readFile(`${file}.gz`);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { raw, facts, audit, bytes, sha256, base: null };
};

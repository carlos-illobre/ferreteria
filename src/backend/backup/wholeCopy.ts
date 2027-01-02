// RF-CF-34, RF-CF-14, RF-CF-18, ADR-0048 §18: a copy of a Google Drive as whoever restores or tests it wants it: a whole .db.gz with its .json. An
// incremental one is put together with its full one, from the same folder, each checked by its sum, and it must give the very database that was
// copied: past here nobody knows there are two kinds.
import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import * as v from "valibot";
import type { CopyCheckFailure } from "./checkCopy";
import { isIncremental } from "./copyNames";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { rebuildDelta } from "./pageDelta";

const hash = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/));
const needsSchema = v.looseObject({
  sha256: hash,
  rawSha256: hash,
  base: v.object({ name: v.pipe(v.string(), v.maxLength(200)), sha256: hash }),
});
type Needs = v.InferOutput<typeof needsSchema>;

export interface GivenCopy {
  bytes: Buffer;
  manifest: Buffer;
  // What this server kept of the file, once it was checked against it; null: nothing more to check.
  sha256: string | null;
}

interface Taking {
  drive: DriveClient;
  // The copies' folder, as it was listed.
  files: readonly DriveFile[];
  copy: DriveFile;
  manifest: DriveFile | undefined;
  // backup_run's SHA-256 of that file; null: not known.
  sha256: string | null;
  // A folder of work; what it leaves there, it takes out.
  workDir: string;
  maxBytes: number;
}

const sumOf = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

const needsOf = (manifest: Buffer): Needs | null => {
  try {
    const parsed = v.safeParse(needsSchema, JSON.parse(String(manifest)));
    return parsed.success ? parsed.output : null;
  } catch {
    return null;
  }
};

const isAsCopied = (given: GivenCopy, needs: Needs): boolean => {
  const sum = sumOf(given.bytes);
  return sum === needs.sha256 && (given.sha256 ?? sum) === sum;
};

const baseOf = async ({ drive, files }: Taking, { base }: Needs): Promise<Buffer | null> => {
  const file = files.find(({ name }) => name === base.name);
  const bytes = file ? await drive.download(file.id) : null;
  return bytes && sumOf(bytes) === base.sha256 ? bytes : null;
};

// As the full copy of that moment would have been.
const asWhole = async (file: string, needs: Needs): Promise<GivenCopy | null> => {
  const raw = createHash("sha256");
  for await (const chunk of createReadStream(file)) raw.update(chunk as Buffer);
  if (raw.digest("hex") !== needs.rawSha256) return null;
  await pipeline(createReadStream(file), createGzip(), createWriteStream(`${file}.gz`));
  const bytes = await readFile(`${file}.gz`);
  const manifest = { ...needs, format: 1, base: undefined, sha256: sumOf(bytes), sizeBytes: bytes.length };
  return { bytes, manifest: Buffer.from(JSON.stringify(manifest)), sha256: null };
};

const putTogether = async (
  { workDir, maxBytes }: Taking,
  delta: Buffer,
  { needs, base }: { needs: Needs; base: Buffer },
): Promise<GivenCopy | null> => {
  const work = join(workDir, `whole-${randomUUID()}`);
  await mkdir(work, { recursive: true });
  const file = join(work, "whole.db");
  try {
    await rebuildDelta({ base, delta, file, maxBytes });
    return await asWhole(file, needs);
  } catch (error) {
    console.error("An incremental copy could not be put together:", error);
    return null;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
};

const given = async ({ drive, copy, manifest, sha256 }: Taking): Promise<GivenCopy> => ({
  bytes: await drive.download(copy.id),
  manifest: manifest ? await drive.download(manifest.id) : Buffer.alloc(0),
  sha256,
});

const incremental = async (taking: Taking, copy: GivenCopy): Promise<GivenCopy | CopyCheckFailure> => {
  const needs = needsOf(copy.manifest);
  if (!needs) return "testDamaged";
  if (!isAsCopied(copy, needs)) return "testDownloadChanged";
  const base = await baseOf(taking, needs);
  if (!base) return "testBaseMissing";
  return (await putTogether(taking, copy.bytes, { needs, base })) ?? "testDamaged";
};

// A full one as it is, for whoever asks to check it (checkCopy).
export const wholeCopy = async (taking: Taking): Promise<GivenCopy | CopyCheckFailure> => {
  const copy = await given(taking);
  return isIncremental(taking.copy.name) ? incremental(taking, copy) : copy;
};

// The server and the terminal, each its own: one may be restoring while the other is.
export const wholeDirOf = (filesDir: string, by: "server" | "terminal"): string =>
  join(dirname(filesDir), by === "server" ? "backup-whole" : "backup-whole-terminal");

// What a cut left there: as big as the database. One at a time works in each.
export const emptyWholeDir = (folder: string): Promise<void> => rm(folder, { recursive: true, force: true });

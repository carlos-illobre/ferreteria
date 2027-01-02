// RF-CF-34, ADR-0048 §18: the last full copy, kept on the server as it went to the Google Drives (data/backup-base/), only while the
// incremental ones are chosen: the next ones are made against it and checked with it, without bringing it back. Lost or
// changed, the next copy is a full one.
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const folderOf = (filesDir: string): string => join(dirname(filesDir), "backup-base");
const fileOf = (filesDir: string): string => join(folderOf(filesDir), "full.db.gz");

const keep = async (filesDir: string, bytes: Buffer): Promise<void> => {
  await mkdir(folderOf(filesDir), { recursive: true, mode: 0o700 });
  await writeFile(`${fileOf(filesDir)}.new`, bytes, { mode: 0o600 });
  await rename(`${fileOf(filesDir)}.new`, fileOf(filesDir));
};

const forget = (filesDir: string): Promise<void> => rm(folderOf(filesDir), { recursive: true, force: true });

// Its path and its bytes, if it is that very copy.
const read = async (filesDir: string, sha256: string): Promise<{ path: string; bytes: Buffer } | null> => {
  const path = fileOf(filesDir);
  const bytes = await readFile(path).catch(() => null);
  return bytes && createHash("sha256").update(bytes).digest("hex") === sha256 ? { path, bytes } : null;
};

export const localBase = { keep, forget, read };

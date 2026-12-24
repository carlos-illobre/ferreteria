// The copy a restore takes (ADR-0048 §12): from Drive by its name, or a .db.gz brought by hand (from resguardo-…/)
// with its .json beside it. Either way the name must be this app's and environment's (§2, capa 4): another app or
// environment is refused before anything is downloaded or read (its .json says it too, checkCopy). And the SHA-256
// this server kept of it in backup_run, when it made it: by its id in Drive, or by its name when brought by hand.
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { copyNameOf } from "./driveCopies";
import { manifestNameOf } from "./restoreCopies";
import type { RestoreSource } from "./restoreOrder";
import { driveCopiesOf, type RestoreRun } from "./restoreRun";

export interface FetchedCopy {
  name: string;
  bytes: Buffer;
  manifest: Buffer;
  driveFileId: string | null;
  sha256: string | null;
}

const recordedSha256 = async (
  run: RestoreRun,
  [column, value]: ["drive_file_id" | "file_name", string],
): Promise<string | null> => {
  const copy = await run.db
    .selectFrom("backup_run")
    .select("sha256")
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where(column, "=", value)
    .orderBy("started_at", "desc")
    .executeTakeFirst();
  return copy?.sha256 ?? null;
};

const fromDrive = async (run: RestoreRun, name: string): Promise<FetchedCopy | string> => {
  const { drive, copies } = await driveCopiesOf(run);
  const found = copies.find((copy) => copy.name === name);
  if (!found) return `No está en Google Drive la copia ${name}: elegila de las que muestra «lista».`;
  const [bytes, manifest] = [await drive.download(found.copy.id), await drive.download(found.manifest.id)];
  const sha256 = await recordedSha256(run, ["drive_file_id", found.copy.id]);
  return { name, bytes, manifest, driveFileId: found.copy.id, sha256 };
};

const readOrNull = (path: string): Promise<Buffer | null> => readFile(path).catch(() => null);

const fromFile = async (run: RestoreRun, path: string): Promise<FetchedCopy | string> => {
  const name = basename(path);
  const bytes = await readOrNull(path);
  if (!bytes) return `No encuentro el archivo ${name}.`;
  const manifest = await readOrNull(manifestNameOf(path));
  if (!manifest)
    return `Falta ${manifestNameOf(name)} al lado de ${name}: copiá los dos archivos de la copia.`;
  return { name, bytes, manifest, driveFileId: null, sha256: await recordedSha256(run, ["file_name", name]) };
};

const nameOf = (source: RestoreSource): string => ("drive" in source ? source.drive : basename(source.file));

// A text: why it cannot be taken.
export const fetchCopy = async (run: RestoreRun, source: RestoreSource): Promise<FetchedCopy | string> => {
  const name = nameOf(source);
  if (!copyNameOf(run.target, name))
    return `La copia ${name} no es de ${run.target.app} en ${run.target.environment}: no se usa.`;
  return "drive" in source ? fromDrive(run, source.drive) : fromFile(run, source.file);
};

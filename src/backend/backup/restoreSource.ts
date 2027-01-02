// The copy a restore takes (ADR-0048 §12): from Drive by its name, or a .db.gz brought by hand (from resguardo-…/)
// with its .json beside it. Either way the name must be this app's and environment's (§2, capa 4): another app or
// environment is refused before anything is downloaded or read (its .json says it too, checkCopy). And the SHA-256
// this server kept of it in backup_run, when it made it: by its id in Drive, or by its name when brought by hand.
// Preproduction takes only a copy that says who was removed in production since: without it they would get in again.
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { accessNowOf, type AccessNow } from "./accessNow";
import { checkDownload, type CopyCheckFailure } from "./checkCopy";
import { DriveError } from "./drive/driveError";
import { copyNameOf } from "./copyNames";
import type { OpenedFolder } from "./driveFolders";
import { keptCopies } from "./keptCopies";
import { manifestNameOf } from "./copyNames";
import { failureText } from "./restoreProblem";
import type { RestoreSource } from "./restoreOrder";
import { driveCopiesOf, type RestoreRun } from "./restoreRun";
import { wholeCopy } from "./wholeCopy";
import { emptyWholeDir, takeWholeDir } from "./wholeDir";

export interface FetchedCopy {
  name: string;
  bytes: Buffer;
  manifest: Buffer;
  driveFileId: string | null;
  sha256: string | null;
  // In preproduction, production's access as `bajar` left it (S7 SRV-2); null: the database in use has it.
  accessNow: AccessNow | null;
}

const recorded = async (run: RestoreRun, name: string): Promise<string | null> => {
  const copy = await run.db
    .selectFrom("backup_run")
    .select("sha256")
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("file_name", "=", name)
    .orderBy("started_at", "desc")
    .executeTakeFirst();
  return copy?.sha256 ?? null;
};

// Of the very file, when this server knows it there; otherwise, by its name.
const recordedIn = async (run: RestoreRun, name: string, fileId: string): Promise<string | null> => {
  const known = (await keptCopies(run.db)).find(({ driveFileId }) => driveFileId === fileId);
  return known ? known.sha256 : recorded(run, name);
};

// From the first Drive where it comes down as it was copied; if in none, as the first one gave it, for the checks to say
// what is wrong.
const fromDrive = async (run: RestoreRun, name: string): Promise<FetchedCopy | string> => {
  const { folders, copies } = await driveCopiesOf(run);
  const found = copies.find((copy) => copy.name === name);
  if (!found) return `No está en Google Drive la copia ${name}: elegila de las que muestra «lista».`;
  const spoilt: FetchedCopy[] = [];
  let broken: CopyCheckFailure | null = null;
  const take = async ({ drive, files }: OpenedFolder, place: (typeof found.places)[number]) => {
    const { copy, manifest } = place;
    const taking = { drive, files, copy, manifest, sha256: await recordedIn(run, copy.name, copy.id) };
    const workDir = run.wholeDir;
    const whole = await wholeCopy({ ...taking, workDir, maxBytes: run.restoreBytes });
    if (typeof whole === "string") {
      broken ??= whole;
      throw new DriveError("uploadChanged");
    }
    const fetched = { name, ...whole, driveFileId: copy.id, accessNow: null };
    if (!checkDownload({ ...fetched, target: run.target })) return fetched;
    spoilt.push(fetched);
    // Another Drive may have it well.
    throw new DriveError("uploadChanged");
  };
  await takeWholeDir(run.wholeDir);
  const taken = folders.fromAny(found.places, take).finally(() => emptyWholeDir(run.wholeDir));
  return taken.catch((error: unknown) => {
    const [first] = spoilt;
    if (first) return first;
    if (broken) return failureText(name, broken, run.target);
    throw error;
  });
};

const readOrNull = (path: string): Promise<Buffer | null> => readFile(path).catch(() => null);

// null: not preproduction, whose own database says it.
const productionAccess = (run: RestoreRun, manifest: Buffer): AccessNow | "missing" | null =>
  run.target.installation === "preproduccion" ? (accessNowOf(manifest) ?? "missing") : null;

const withoutAccess = (name: string): string =>
  `La copia ${name} no dice a quiénes se sacó en producción después de hacerla: bajala con «backup-restore.sh bajar» en producción, con su aplicación al día. No se tocó nada.`;

const fromFile = async (run: RestoreRun, path: string): Promise<FetchedCopy | string> => {
  const name = basename(path);
  const bytes = await readOrNull(path);
  if (!bytes) return `No encuentro el archivo ${name}.`;
  const manifest = await readOrNull(manifestNameOf(path));
  if (!manifest)
    return `Falta ${manifestNameOf(name)} al lado de ${name}: copiá los dos archivos de la copia.`;
  const accessNow = productionAccess(run, manifest);
  if (accessNow === "missing") return withoutAccess(name);
  const sha256 = await recorded(run, name);
  return { name, bytes, manifest, driveFileId: null, sha256, accessNow };
};

const nameOf = (source: RestoreSource): string => ("drive" in source ? source.drive : basename(source.file));

// A text: why it cannot be taken.
export const fetchCopy = async (run: RestoreRun, source: RestoreSource): Promise<FetchedCopy | string> => {
  const name = nameOf(source);
  if (!copyNameOf(run.target, name))
    return `La copia ${name} no es de ${run.target.app} en ${run.target.environment}: no se usa.`;
  return "drive" in source ? fromDrive(run, source.drive) : fromFile(run, source.file);
};

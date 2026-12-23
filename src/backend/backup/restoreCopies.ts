// The copies a restore can take from Drive (ADR-0048 §12 `lista`, §2 capa 4): the .db.gz of this app and environment
// in the folder, each with its .json beside it, newest first (the name starts with its UTC time).
import type { BackupCopyKind } from "@shared/backup/types";
import type { CopyTarget } from "./copyTarget";
import type { DriveFile } from "./drive/driveFile";
import { copyNameOf } from "./driveCopies";

export interface RestoreCopy {
  name: string;
  kind: BackupCopyKind;
  copy: DriveFile;
  manifest: DriveFile;
}

export const manifestNameOf = (name: string): string => name.replace(/\.db\.gz$/, ".json");

export const restoreCopies = (target: CopyTarget, files: readonly DriveFile[]): RestoreCopy[] =>
  files
    .flatMap((copy) => {
      const named = copyNameOf(target, copy.name);
      const manifest = files.find(({ name }) => name === manifestNameOf(copy.name));
      return named && manifest ? [{ name: copy.name, kind: named.kind, copy, manifest }] : [];
    })
    .sort((a, b) => b.name.localeCompare(a.name));

const megabytes = (bytes: number): string =>
  `${(bytes / 1_000_000).toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;

// One line per copy, as `lista` prints it: the name (with its date and kind) and its size.
export const copyLines = (copies: readonly RestoreCopy[]): string[] =>
  copies.length === 0
    ? ["No hay copias en Google Drive todavía."]
    : copies.map(({ name, copy }) => `${name}  (${megabytes(copy.size)})`);

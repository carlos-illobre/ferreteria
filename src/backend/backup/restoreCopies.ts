// The copies a restore can take from Drive (ADR-0048 §12 `lista`, §2 capa 4): the .db.gz of this app and environment
// in the folder, each with its .json beside it, newest first (the name starts with its UTC time).
import { sizeText } from "@shared/backup/sizeText";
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

// One line per copy, as `lista` prints it: the name (with its date and kind) and its size.
export const copyLines = (copies: readonly RestoreCopy[]): string[] =>
  copies.length === 0
    ? ["No hay copias en Google Drive todavía."]
    : copies.map(({ name, copy }) => `${name}  (${sizeText(copy.size)})`);

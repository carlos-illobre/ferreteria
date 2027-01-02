// The copies a restore can take from Drive (ADR-0048 §12 `lista`, §2 capa 4): the .db.gz of this app and environment
// in the folder, each with its .json beside it, newest first (the name starts with its UTC time).
import { groupBy } from "@shared/arrays/groupBy";
import { sizeText } from "@shared/backup/sizeText";
import type { BackupCopyKind } from "@shared/backup/types";
import type { CopyTarget } from "./copyTarget";
import type { DriveFile } from "./drive/driveFile";
import { copyNameOf } from "./driveCopies";

export interface RestoreCopy {
  name: string;
  kind: BackupCopyKind;
  // In each Drive that has it (RF-CF-31): the same copy, by its name.
  places: { slot: number; copy: DriveFile; manifest: DriveFile }[];
}

export const manifestNameOf = (name: string): string => name.replace(/\.db\.gz$/, ".json");

interface Folder {
  slot: number;
  files: readonly DriveFile[];
}

const inFolder = (target: CopyTarget, { slot, files }: Folder): RestoreCopy[] =>
  files.flatMap((copy) => {
    const named = copyNameOf(target, copy.name);
    const manifest = files.find(({ name }) => name === manifestNameOf(copy.name));
    return named && manifest
      ? [{ name: copy.name, kind: named.kind, places: [{ slot, copy, manifest }] }]
      : [];
  });

export const restoreCopies = (target: CopyTarget, folders: readonly Folder[]): RestoreCopy[] => {
  const all = folders.flatMap((folder) => inFolder(target, folder));
  return [...groupBy(all, ({ name }) => name).values()]
    .map((same) => ({ ...(same[0] as RestoreCopy), places: same.flatMap(({ places }) => places) }))
    .sort((a, b) => b.name.localeCompare(a.name));
};

// One line per copy, as `lista` prints it: the name (with its date and kind) and its size.
export const copyLines = (copies: readonly RestoreCopy[]): string[] =>
  copies.length === 0
    ? ["No hay copias en Google Drive todavía."]
    : copies.map(({ name, places }) => `${name}  (${sizeText(Number(places[0]?.copy.size))})`);

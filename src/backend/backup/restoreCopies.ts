// The copies a restore can take from Drive (ADR-0048 §12 `lista`, §2 capa 4): the .db.gz of this app and environment
// in the folder, each with its .json beside it, newest first (the name starts with its UTC time).
import { groupBy } from "@shared/arrays/groupBy";
import { sizeText } from "@shared/backup/sizeText";
import type { BackupCopyKind } from "@shared/backup/types";
import type { CopyTarget } from "./copyTarget";
import type { DriveFile } from "./drive/driveFile";
import { copyNameOf, isIncremental, manifestNameOf, wholeNameOf } from "./copyNames";

export interface RestoreCopy {
  name: string;
  kind: BackupCopyKind;
  // In each Drive that has it (RF-CF-31): the same copy, by its name.
  places: { slot: number; copy: DriveFile; manifest: DriveFile }[];
}

interface Folder {
  slot: number;
  files: readonly DriveFile[];
}

// An incremental one is offered only with its full one beside it, as it was copied (wholeCopy checks both again).
const canBeWhole = ({ name, appProperties }: DriveFile, files: readonly DriveFile[]): boolean =>
  !isIncremental(name) ||
  files.some(
    (full) =>
      full.name === appProperties["base"] &&
      (full.sha256Checksum ?? appProperties["baseSha256"]) === appProperties["baseSha256"],
  );

const inFolder = (target: CopyTarget, { slot, files }: Folder): RestoreCopy[] =>
  files.flatMap((copy) => {
    const named = canBeWhole(copy, files) ? copyNameOf(target, copy.name) : null;
    const manifest = files.find(({ name }) => name === manifestNameOf(copy.name));
    return named && manifest
      ? [{ name: wholeNameOf(copy.name), kind: named.kind, places: [{ slot, copy, manifest }] }]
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
    : copies.map(({ name, places }) => {
        const [first] = places;
        const size = sizeText(Number(first?.copy.size));
        return `${name}  (${size}${isIncremental(String(first?.copy.name)) ? ", incremental" : ""})`;
      });

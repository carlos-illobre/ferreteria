// RF-CF-31, RF-CF-08, RF-CF-12, ADR-0048 §16: each Google Drive as «Copias de seguridad» shows it, by its number and never by
// its account: since when, the last copy that got there, what the copies take and what is free, why the last one is not
// there and, until its first good copy, the new folder to move. Also one Google cut, until it is connected again.
import type { Kysely } from "kysely";
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import { backupReasons } from "@shared/backup/backupReasons";
import type { BackupDriveShown } from "@shared/backup/types";
import { sumBy } from "@shared/arrays/sumBy";
import { whenText } from "@backend/app/whenText";
import type { Database } from "@backend/db/schema";
import { missedCopies, type MissedCopy } from "./copyPlaces";
import { filesFolderName } from "./driveFiles";
import { driveRows, type DriveRow } from "./drives";
import type { KeptFile } from "./keptCopies";

export interface DrivesAsked {
  app: string;
  environment: BackupEnvironment;
  now: Date;
  // The ones connected.
  slots: readonly number[];
}

type Space = Pick<
  Database["backup_drive_space"],
  "free_bytes" | "files_pending" | "files_reason" | "arrived_at"
>;

interface Shown {
  row: Pick<DriveRow, "slot" | "folderId" | "filesFolderId" | "connectedAt">;
  isConnected: boolean;
  files: readonly KeptFile[];
  missed: readonly MissedCopy[];
  space: Space;
  filesBytes: number;
}

const reasonOf = (reason: string): string =>
  (
    (backupReasons as Record<string, { text: (params: object) => string } | undefined>)[reason] ??
    backupReasons.copyFailed
  ).text({});

const problemOf = ({ isConnected, missed, space }: Shown, lastAt: string | null): string | null => {
  if (!isConnected) return backupReasons.accessCut.text({});
  const upToDateAt = space.arrived_at ?? lastAt ?? "";
  const last = missed.find(({ startedAt }) => startedAt > upToDateAt);
  return last ? reasonOf(last.reason) : null;
};

const shownAt = (at: string | null, now: Date): string | null => at && whenText(new Date(at), now);

const folderUrl = (id: string): string => `https://drive.google.com/drive/folders/${id}`;

const noSpace: Space = { free_bytes: null, files_pending: null, files_reason: null, arrived_at: null };

// The copies' until its first good one; the files', until all of them are there.
const toMove = (
  one: Shown,
  target: Pick<DrivesAsked, "app" | "environment">,
): BackupDriveShown["foldersToMove"] => {
  const { folderId, filesFolderId } = one.row;
  const asked = [
    { name: target.environment, id: one.files.length === 0 ? folderId : null },
    { name: filesFolderName(target), id: one.space.files_pending ? filesFolderId : null },
  ];
  const shown = one.isConnected ? asked : [];
  return shown.flatMap(({ name, id }) => (id === null ? [] : [{ name, url: folderUrl(id) }]));
};

const lastOf = (files: readonly KeptFile[]): string | null =>
  files.reduce<string | null>((last, { startedAt }) => (last && last > startedAt ? last : startedAt), null);

const shownOne = (one: Shown, { app, environment, now }: DrivesAsked): BackupDriveShown => {
  const { row, isConnected, files, space } = one;
  const lastAt = lastOf(files);
  return {
    ...{ slot: row.slot, isConnected, freeBytes: space.free_bytes },
    since: shownAt(row.connectedAt, now),
    lastGood: shownAt(lastAt, now),
    copies: files.length,
    bytes: sumBy([...files], ({ sizeBytes }) => sizeBytes),
    problem: problemOf(one, lastAt),
    foldersToMove: toMove(one, { app, environment }),
    filesBytes: one.filesBytes,
    filesPending: space.files_pending ?? 0,
    filesProblem: space.files_reason && reasonOf(space.files_reason),
  };
};

export const drivesShown = async (
  db: Kysely<Database>,
  { files, ...asked }: DrivesAsked & { files: readonly KeptFile[] },
): Promise<BackupDriveShown[]> => {
  const missed = await missedCopies(db);
  const spaces = await db
    .selectFrom("backup_drive_space")
    .select(["slot", "free_bytes", "files_pending", "files_reason", "arrived_at"])
    .execute();
  const rows = (await driveRows(db)).filter(
    ({ slot, cutAt }) => asked.slots.includes(slot) || cutAt !== null,
  );
  const sent = await db
    .selectFrom("backup_drive_file")
    .select(["slot", "size_bytes"])
    .where("drive_file_id", "is not", null)
    .execute();
  return rows.map((row) =>
    shownOne(
      {
        row,
        isConnected: asked.slots.includes(row.slot),
        files: files.filter(({ slot }) => slot === row.slot),
        missed: missed.filter(({ slot }) => slot === row.slot),
        space: spaces.find(({ slot }) => slot === row.slot) ?? noSpace,
        filesBytes: sumBy(
          sent.filter(({ slot }) => slot === row.slot),
          ({ size_bytes }) => size_bytes,
        ),
      },
      asked,
    ),
  );
};

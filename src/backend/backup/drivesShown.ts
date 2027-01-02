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
import { driveRows, type DriveRow } from "./drives";
import type { KeptFile } from "./keptCopies";

export interface DrivesAsked {
  environment: BackupEnvironment;
  now: Date;
  // The ones connected.
  slots: readonly number[];
}

interface Shown {
  row: Pick<DriveRow, "slot" | "folderId" | "connectedAt">;
  isConnected: boolean;
  files: readonly KeptFile[];
  missed: readonly MissedCopy[];
  freeBytes: number | null;
}

const reasonOf = (reason: string): string =>
  (
    (backupReasons as Record<string, { text: (params: object) => string } | undefined>)[reason] ??
    backupReasons.copyFailed
  ).text({});

const problemOf = ({ isConnected, missed }: Shown, lastAt: string | null): string | null => {
  if (!isConnected) return backupReasons.accessCut.text({});
  const [last] = missed;
  return last && (lastAt === null || last.startedAt > lastAt) ? reasonOf(last.reason) : null;
};

const shownAt = (at: string | null, now: Date): string | null => at && whenText(new Date(at), now);

const toMove = ({ row: { folderId }, isConnected, files }: Shown, name: BackupEnvironment) =>
  isConnected && folderId && files.length === 0
    ? { name, url: `https://drive.google.com/drive/folders/${folderId}` }
    : null;

const shownOne = (one: Shown, { environment, now }: DrivesAsked): BackupDriveShown => {
  const { row, isConnected, files, freeBytes } = one;
  const lastAt = files.reduce<string | null>(
    (last, { startedAt }) => (last && last > startedAt ? last : startedAt),
    null,
  );
  return {
    ...{ slot: row.slot, isConnected, freeBytes },
    since: shownAt(row.connectedAt, now),
    lastGood: shownAt(lastAt, now),
    copies: files.length,
    bytes: sumBy([...files], ({ sizeBytes }) => sizeBytes),
    problem: problemOf(one, lastAt),
    folderToMove: toMove(one, environment),
  };
};

export const drivesShown = async (
  db: Kysely<Database>,
  { files, ...asked }: DrivesAsked & { files: readonly KeptFile[] },
): Promise<BackupDriveShown[]> => {
  const missed = await missedCopies(db);
  const spaces = await db.selectFrom("backup_drive_space").select(["slot", "free_bytes"]).execute();
  const rows = (await driveRows(db)).filter(
    ({ slot, cutAt }) => asked.slots.includes(slot) || cutAt !== null,
  );
  return rows.map((row) =>
    shownOne(
      {
        row,
        isConnected: asked.slots.includes(row.slot),
        files: files.filter(({ slot }) => slot === row.slot),
        missed: missed.filter(({ slot }) => slot === row.slot),
        freeBytes: spaces.find(({ slot }) => slot === row.slot)?.free_bytes ?? null,
      },
      asked,
    ),
  );
};

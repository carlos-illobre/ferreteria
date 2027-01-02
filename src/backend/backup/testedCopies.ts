// Which copies the restore test tries (RF-CF-18, ADR-0048 §10): the last good one and the oldest one kept (almost
// always the oldest annual), once when they are the same; and how a person reads which one failed: «La copia anual
// de 2027». The last one is never one dated ahead while there is another (latestDate, RNF-33).
import type { Kysely } from "kysely";
import { copyKindNames } from "@shared/backup/copyKindNames";
import type { BackupCopyKind } from "@shared/backup/types";
import { businessDay } from "@backend/app/businessDay";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import { eachCopy, keptCopies } from "./keptCopies";
import { latestDate } from "./latestDate";

export interface TestedCopy {
  id: string;
  fileName: string;
  copyKind: BackupCopyKind;
  startedAt: string;
  // Of its .db.gz, as this server sent it (or Drive's appProperties, when backup_run was rebuilt).
  sha256: string | null;
  // The Drives that have it (RF-CF-31).
  places: { slot: number; driveFileId: string }[];
}

// A few dozen rows at most: the retention keeps them few (§7). slots: the Drives that may answer.
export const testedCopies = async (
  db: Kysely<Database>,
  { now, slots }: { now: Date; slots: readonly number[] },
): Promise<TestedCopy[]> => {
  const files = (await keptCopies(db)).filter(({ slot }) => slots.includes(slot));
  const copies = eachCopy(files)
    .sort((one, other) => other.startedAt.localeCompare(one.startedAt) || other.id.localeCompare(one.id))
    .map(({ id, fileName, kind, startedAt, sha256 }) => ({
      ...{ id, fileName, copyKind: kind, startedAt, sha256 },
      places: files.filter((file) => file.id === id),
    }));
  const last = copies.find(({ startedAt }) => startedAt <= latestDate(now)) ?? copies[0];
  return [...new Set([last, copies.at(-1)])].filter((copy) => copy !== undefined);
};

export const copyWords = ({ copyKind, startedAt }: Pick<TestedCopy, "copyKind" | "startedAt">): string => {
  const at = new Date(startedAt);
  const [year, month, day] = businessDay(at).split("-") as [string, string, string];
  if (copyKind === "anual") return `La copia anual de ${year}`;
  return `La copia ${copyKindNames[copyKind].one} del ${day}/${month}/${year} a las ${shopClock(at)}`;
};

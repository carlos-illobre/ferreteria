// RF-CF-32, ADR-0048 §17: which files may go from a Google Drive: only what is positively known that nobody needs. Every copy kept there, as
// its folder lists them and as this server knows them, has its files noted (backup_drive_noted), none of them needs it, and
// neither does the last copy noted, which may still be on its way. With one copy of which nothing is known (of before a
// restore, of another server), nothing goes.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { CopyTarget } from "./copyTarget";
import { copyNameOf } from "./driveCopies";
import type { DriveClient } from "./drive/driveClient";
import { fileRows } from "./driveFiles";
import { keptCopies } from "./keptCopies";
import { copyMinute } from "./neededFiles";

export interface CopiesFolder {
  db: Kysely<Database>;
  slot: number;
  drive: DriveClient;
  target: CopyTarget;
  // Of the copies.
  copiesFolderId: string;
}

type FileRow = Database["backup_drive_file"];

const keptThere = async ({ db, slot, drive, target, copiesFolderId }: CopiesFolder): Promise<string[]> => {
  const listed = (await drive.list(copiesFolderId)).flatMap(
    ({ name }) => copyNameOf(target, name)?.startedAt ?? [],
  );
  const known = (await keptCopies(db)).filter((copy) => copy.slot === slot);
  return [...new Set([...listed, ...known.map(({ startedAt }) => copyMinute(startedAt))])];
};

const notedOf = async ({ db, slot }: CopiesFolder): Promise<string[]> =>
  (
    await db
      .selectFrom("backup_drive_noted")
      .select("copy_at")
      .where("slot", "=", slot)
      .orderBy("copy_at")
      .execute()
  ).map(({ copy_at }) => copy_at);

// From the first to the last copy that needed it: one in the middle that did not counts as if it did.
const isNeededBy = ({ needed_from, needed_until }: FileRow, copyAt: string): boolean =>
  copyAt >= needed_from && copyAt <= needed_until;

// What is noted is read after the list: a copy made meanwhile is the last noted.
export const freeFiles = async (folder: CopiesFolder): Promise<FileRow[]> => {
  const kept = await keptThere(folder);
  const noted = await notedOf(folder);
  const last = noted.at(-1);
  if (last === undefined || !kept.every((copyAt) => noted.includes(copyAt))) return [];
  const rows = await fileRows(folder.db, folder.slot);
  return rows.filter((row) => ![...kept, last].some((copyAt) => isNeededBy(row, copyAt)));
};

// The copies each Drive has against the ones kept there (RF-CF-13, ADR-0048 §9.4 and §11.6), after each good copy.
// After a restore backup_run comes empty (the snapshot does not carry it): first it is made again from the folder's
// list, by the names and appProperties of this app's and environment's copies. Then a kept copy that Drive no longer
// has, and that the app did not take out, is told once through reportBackupProblem and no longer counts as kept.
import type { BackupCopyKind } from "@shared/backup/types";
import type { Kysely } from "kysely";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { leavePlace, placeCopy } from "./copyPlaces";
import type { CopyTarget } from "./copyTarget";
import type { CopyRun } from "./copyRun";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { keptCopies, type KeptFile } from "./keptCopies";
import { reportBackupProblem } from "./reportBackupProblem";

const kinds = "frecuente|diaria|semanal|mensual|anual|manual";

interface NamedCopy {
  startedAt: string;
  kind: BackupCopyKind;
}

// <app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>.db.gz of this target only (§2, capa 4).
export const copyNameOf = (target: CopyTarget, name: string): NamedCopy | null => {
  const prefix = `${target.app}-${target.environment}-`;
  const rest = name.startsWith(prefix) ? name.slice(prefix.length) : "";
  const found = new RegExp(`^(\\d{4}-\\d{2}-\\d{2})T(\\d{2})(\\d{2})Z-(${kinds})\\.db\\.gz$`).exec(rest);
  if (!found) return null;
  const [, day, hour, minute, kind] = found as unknown as [string, string, string, string, BackupCopyKind];
  return { startedAt: `${day}T${hour}:${minute}:00.000Z`, kind };
};

const countOf = (text: string | undefined): number | null =>
  text !== undefined && /^\d{1,6}$/.test(text) ? Number(text) : null;

const instantOf = (text: string | undefined): string | null =>
  text !== undefined && !Number.isNaN(Date.parse(text)) ? new Date(text).toISOString() : null;

const rebuiltRow = (file: DriveFile, copy: NamedCopy) => ({
  id: newId(new Date(copy.startedAt)),
  operation: "copy" as const,
  copy_kind: copy.kind,
  status: "done" as const,
  busy: null,
  started_at: copy.startedAt,
  finished_at: copy.startedAt,
  file_name: file.name,
  drive_file_id: null,
  size_bytes: file.size,
  raw_bytes: null,
  sha256: file.appProperties["sha256"] ?? null,
  raw_sha256: file.appProperties["rawSha256"] ?? null,
  reason: null,
  reason_params: null,
  trashed_at: null,
  keep_count: countOf(file.appProperties["keepCount"]),
  keep_until: instantOf(file.appProperties["keepUntil"]),
  missing_at: null,
  deletion_notice_at: null,
  mark_install_id: null,
  is_notified: 1 as const,
});

export interface ListedCopies {
  slot: number;
  drive: DriveClient;
  folderId: string;
  listed: readonly DriveFile[];
  // The copy that Drive just took.
  lastId: string;
}

// Whether another copy was ever kept in that Drive.
const hasOthers = async (db: Kysely<Database>, { slot, lastId }: ListedCopies): Promise<boolean> => {
  const found =
    slot === 1
      ? await db
          .selectFrom("backup_run")
          .select("id")
          .where("operation", "=", "copy")
          .where("drive_file_id", "is not", null)
          .where("id", "!=", lastId)
          .executeTakeFirst()
      : await db
          .selectFrom("backup_drive_copy")
          .select("run_id")
          .where("slot", "=", slot)
          .where("drive_file_id", "is not", null)
          .where("run_id", "!=", lastId)
          .executeTakeFirst();
  return found !== undefined;
};

// The same copy, already known from another Drive, by its name; or a new row.
const runOf = async (db: Kysely<Database>, file: DriveFile, copy: NamedCopy): Promise<string> => {
  const known = await db
    .selectFrom("backup_run")
    .select("id")
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("file_name", "=", file.name)
    .executeTakeFirst();
  if (known) return known.id;
  const row = rebuiltRow(file, copy);
  await db.insertInto("backup_run").values(row).execute();
  return row.id;
};

// Only when nothing is known of that Drive but the copy it just took.
const rebuild = async (run: CopyRun, asked: ListedCopies): Promise<void> => {
  const { slot, listed } = asked;
  if (await hasOthers(run.db, asked)) return;
  const here = (await keptCopies(run.db)).filter((copy) => copy.slot === slot);
  const known = new Set(here.map(({ driveFileId }) => driveFileId));
  const found = listed.flatMap((file) => {
    const copy = known.has(file.id) ? null : copyNameOf(run.target, file.name);
    return copy ? [{ file, copy }] : [];
  });
  for (const { file, copy } of found)
    await placeCopy(run.db, { runId: await runOf(run.db, file, copy), slot }, file.id);
};

// One the list does not show is asked for by its id: a list may take a while to show the last ones.
const goneFrom = async (
  run: CopyRun,
  { slot, listed, drive, folderId }: ListedCopies,
): Promise<KeptFile[]> => {
  const ids = new Set(listed.map(({ id }) => id));
  const unseen = (await keptCopies(run.db)).filter(
    (copy) => copy.slot === slot && !ids.has(copy.driveFileId),
  );
  const gone: KeptFile[] = [];
  for (const copy of unseen) if (!(await drive.isThere(copy.driveFileId, folderId))) gone.push(copy);
  return gone;
};

const reportMissing = async (run: CopyRun, asked: ListedCopies): Promise<void> => {
  const { slot } = asked;
  const gone = await goneFrom(run, asked);
  const now = run.clock();
  for (const { id, kind: copyKind, startedAt: copyAt, fileName } of gone) {
    await reportBackupProblem(run.db, {
      reason: "copyMissing",
      params: { name: fileName, drive: slot },
      now,
      anomaly: async () => ({
        type: "backupCopyMissing",
        data: { copyKind, copyAt, seenAt: now.toISOString(), drive: slot },
      }),
    });
    await leavePlace(run.db, { runId: id, slot }, { missing_at: now.toISOString() });
  }
};

export const compareDriveCopies = async (run: CopyRun, asked: ListedCopies): Promise<void> => {
  await rebuild(run, asked);
  await reportMissing(run, asked);
};

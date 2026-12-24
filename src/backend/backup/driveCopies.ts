// The copies Drive has against the ones backup_run keeps (RF-CF-13, ADR-0048 §9.4 and §11.6), after each good copy.
// After a restore backup_run comes empty (the snapshot does not carry it): first it is made again from the folder's
// list, by the names and appProperties of this app's and environment's copies. Then a kept copy that Drive no longer
// has, and that the app did not take out, is told once through reportBackupProblem and no longer counts as kept.
import type { BackupCopyKind } from "@shared/backup/types";
import { newId } from "@backend/app/newId";
import type { CopyTarget } from "./copyTarget";
import type { CopyRun } from "./copyRun";
import type { DriveFile } from "./drive/driveFile";
import { reportBackupProblem } from "./reportBackupProblem";

const kinds = "frecuente|diaria|semanal|mensual|anual|manual";

// <app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>.db.gz of this target only (§2, capa 4).
export const copyNameOf = (
  target: CopyTarget,
  name: string,
): { startedAt: string; kind: BackupCopyKind } | null => {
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

const rebuiltRow = (file: DriveFile, copy: { startedAt: string; kind: BackupCopyKind }) => ({
  id: newId(new Date(copy.startedAt)),
  operation: "copy" as const,
  copy_kind: copy.kind,
  status: "done" as const,
  busy: null,
  started_at: copy.startedAt,
  finished_at: copy.startedAt,
  file_name: file.name,
  drive_file_id: file.id,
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

// Only when backup_run has no copy but the one running.
const rebuild = async (run: CopyRun, listed: readonly DriveFile[]): Promise<void> => {
  const other = await run.db
    .selectFrom("backup_run")
    .select("id")
    .where("operation", "=", "copy")
    .where("id", "!=", run.runId)
    .executeTakeFirst();
  if (other) return;
  const sent = await run.db
    .selectFrom("backup_run")
    .select("drive_file_id")
    .where("id", "=", run.runId)
    .executeTakeFirstOrThrow();
  for (const file of listed) {
    const copy = copyNameOf(run.target, file.name);
    if (copy && file.id !== sent.drive_file_id)
      await run.db.insertInto("backup_run").values(rebuiltRow(file, copy)).execute();
  }
};

const reportMissing = async (run: CopyRun, listed: readonly DriveFile[]): Promise<void> => {
  const ids = new Set(listed.map(({ id }) => id));
  const kept = await run.db
    .selectFrom("backup_run")
    .select(["id", "file_name", "drive_file_id", "copy_kind as copyKind", "started_at as copyAt"])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("trashed_at", "is", null)
    .where("missing_at", "is", null)
    .$narrowType<{ copyKind: BackupCopyKind }>()
    .execute();
  const now = run.clock();
  for (const copy of kept.filter(({ drive_file_id }) => drive_file_id !== null && !ids.has(drive_file_id))) {
    const { copyKind, copyAt } = copy;
    await reportBackupProblem(run.db, {
      reason: "copyMissing",
      params: { name: String(copy.file_name) },
      now,
      anomaly: async () => ({
        type: "backupCopyMissing",
        data: { copyKind, copyAt, seenAt: now.toISOString() },
      }),
    });
    await run.db
      .updateTable("backup_run")
      .set({ missing_at: now.toISOString() })
      .where("id", "=", copy.id)
      .execute();
  }
};

export const compareDriveCopies = async (run: CopyRun, listed: readonly DriveFile[]): Promise<void> => {
  await rebuild(run, listed);
  await reportMissing(run, listed);
};

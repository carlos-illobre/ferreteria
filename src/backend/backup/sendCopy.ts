// The copy to Drive (RF-CF-11, ADR-0048 §2, §4 and §9.1, §9.3): only into the folder whose mark is this app's and
// environment's (a mark of another install, same app and environment, is accepted and recorded on the run); the
// .db.gz with its SHA-256 in appProperties, checked against what Drive kept (C7's upload trashes it and fails if not),
// then its .json. A .json that does not go up takes its .db.gz to the trash: a copy is both. appProperties also carry
// what backup_run needs to be made again from Drive after a restore (§9.4): the snapshot's SHA-256 and the retention.
import { chosenFileKinds } from "@shared/backup/backupFileKinds";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { BackupCopyKind } from "@shared/backup/types";
import { copyBaseName } from "./copyTarget";
import type { CopyRun } from "./copyRun";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import { driveMark } from "./drive/driveMark";
import type { DriveRow } from "./drives";
import type { PackedCopy } from "./prepareCopy";
import type { Keep } from "./retention";

export interface CopyFolder {
  folderId: string;
  installId: string;
}

// row: what this server knows of that Drive (ADR-0048 §16).
export const checkedFolder = async (
  run: CopyRun,
  { drive, row }: { drive: DriveClient; row: DriveRow | undefined },
): Promise<CopyFolder> => {
  if (!row?.folderId) throw new DriveError("notConnected");
  const { folderId, installId } = row;
  const mark = await driveMark.check(drive, { folderId, ...run.target });
  if (mark.installId !== installId)
    await run.db
      .updateTable("backup_run")
      .set({ mark_install_id: mark.installId })
      .where("id", "=", run.runId)
      .execute();
  return { folderId, installId };
};

// The copy it goes as: this run's, or the last good one, when it only goes where it was not (ADR-0048 §16).
export interface CopyIdentity {
  kind: BackupCopyKind;
  startedAt: Date;
}

interface Sending {
  settings: BackupSettingValues;
  as: CopyIdentity;
  drive: DriveClient;
  folder: CopyFolder;
  copy: PackedCopy;
  keep: Keep;
}

const manifestOf = (run: CopyRun, { settings, as, folder, copy }: Sending): Buffer =>
  Buffer.from(
    JSON.stringify({
      // 2: an incremental one, which a version of before cannot read (§18).
      format: copy.base ? 2 : 1,
      ...(copy.base && { base: copy.base }),
      app: run.target.app,
      environment: run.target.environment,
      installId: folder.installId,
      createdAt: as.startedAt.toISOString(),
      migration: copy.facts.migration,
      sha256: copy.sha256,
      sizeBytes: copy.bytes.length,
      rawSha256: copy.raw.sha256,
      rawBytes: copy.raw.bytes,
      rows: copy.facts.rows,
      audit: copy.audit,
      // RF-CF-32: what goes with it, by its kinds; the database in it says which files.
      files: chosenFileKinds(settings),
    }),
  );

// The .db.gz's name and its id in Drive.
export const sendCopy = async (run: CopyRun, sending: Sending): Promise<{ name: string; id: string }> => {
  const { as, drive, folder, copy } = sending;
  const name = copyBaseName(run.target, { kind: as.kind, at: as.startedAt });
  const fileName = `${name}.${copy.base ? "inc" : "db"}.gz`;
  const { folderId } = folder;
  const { keepCount, keepUntil } = sending.keep;
  const appProperties = {
    sha256: copy.sha256,
    rawSha256: copy.raw.sha256,
    ...(copy.base && { base: copy.base.name, baseSha256: copy.base.sha256 }),
    ...(keepCount === null ? {} : { keepCount: String(keepCount) }),
    ...(keepUntil === null ? {} : { keepUntil }),
  };
  const sent = await drive.upload({
    folderId,
    name: fileName,
    mimeType: "application/gzip",
    bytes: copy.bytes,
    appProperties,
  });
  const bytes = manifestOf(run, sending);
  await drive
    .upload({ folderId, name: `${name}.json`, mimeType: "application/json", bytes })
    .catch(async (error: unknown) => {
      await drive.trash(sent.id);
      throw error;
    });
  return { name: fileName, id: sent.id };
};

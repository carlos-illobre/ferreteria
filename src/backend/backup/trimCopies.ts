// After each good copy, never after a failed one (RF-CF-10, ADR-0048 §7 and §9.5): the copies the retention does not
// keep go to Drive's trash, the .db.gz and its .json, never deleted (the trash keeps them 30 days, so a mistake of the
// app is undone from Drive). An annual, only by a clock that is sure (sureNow, RNF-33). Only this app's and environment's copies, which backup_run
// records, and in each Drive its own (ADR-0048 §16).
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { sureNow } from "@backend/app/sureNow";
import type { CopyRun } from "./copyRun";
import { copyNameOf } from "./driveCopies";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { leavePlace } from "./copyPlaces";
import { keptCopies } from "./keptCopies";
import { surplusOf } from "./retention";

const yearDays = 365;

interface Trimming {
  slot: number;
  drive: DriveClient;
  listed: readonly DriveFile[];
  settings: BackupSettingValues;
  lastId: string;
}

export const trimCopies = async (
  run: CopyRun,
  { slot, drive, listed, settings, lastId }: Trimming,
): Promise<void> => {
  const copies = (await keptCopies(run.db)).filter((copy) => copy.slot === slot);
  const clock = run.clock();
  const now = clock.toISOString();
  const sure = (await sureNow(run.db, clock, yearDays))?.toISOString() ?? null;
  const surplus = surplusOf(copies, { settings, now, sure, lastId });
  for (const copy of surplus.filter(({ fileName }) => copyNameOf(run.target, fileName))) {
    await drive.trash(copy.driveFileId);
    const json = listed.find(({ name }) => name === copy.fileName.replace(/\.db\.gz$/, ".json"));
    if (json) await drive.trash(json.id);
    await leavePlace(run.db, { runId: copy.id, slot }, { trashed_at: now });
  }
};

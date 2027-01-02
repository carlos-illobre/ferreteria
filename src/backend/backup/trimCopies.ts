// After each good copy, never after a failed one (RF-CF-10, ADR-0048 §7 and §9.5): the copies the retention does not
// keep go to Drive's trash, the .db.gz and its .json, never deleted (the trash keeps them 30 days, so a mistake of the
// app is undone from Drive). An annual, only by a clock that is sure (sureNow, RNF-33). Only this app's and environment's copies, which backup_run
// records, and in each Drive its own (ADR-0048 §16).
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { sureNow } from "@backend/app/sureNow";
import type { CopyRun } from "./copyRun";
import { copyNameOf, manifestNameOf } from "./copyNames";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { leavePlace } from "./copyPlaces";
import { keptCopies, type KeptFile } from "./keptCopies";
import { surplusOf } from "./retention";

const yearDays = 365;

interface Trimming {
  slot: number;
  drive: DriveClient;
  listed: readonly DriveFile[];
  settings: BackupSettingValues;
  lastId: string;
}

// RF-CF-34: a full one stays while an incremental one that stays needs it, also one only the Drive's list knows.
const neededFulls = (
  surplus: readonly KeptFile[],
  { copies, listed }: { copies: readonly KeptFile[]; listed: readonly DriveFile[] },
): Set<string> => {
  const going = new Set(surplus.map(({ fileName }) => fileName));
  const known = copies.map(({ fileName, baseName }) => ({ name: fileName, base: baseName }));
  const there = listed.map(({ name, appProperties }) => ({ name, base: appProperties["base"] ?? null }));
  return new Set(
    [...known, ...there].flatMap(({ name, base }) => (base !== null && !going.has(name) ? [base] : [])),
  );
};

export const trimCopies = async (
  run: CopyRun,
  { slot, drive, listed, settings, lastId }: Trimming,
): Promise<void> => {
  const copies = (await keptCopies(run.db)).filter((copy) => copy.slot === slot);
  const clock = run.clock();
  const now = clock.toISOString();
  const sure = (await sureNow(run.db, clock, yearDays))?.toISOString() ?? null;
  const surplus = surplusOf(copies, { settings, now, sure, lastId });
  const needed = neededFulls(surplus, { copies, listed });
  const leaving = surplus.filter(({ fileName }) => copyNameOf(run.target, fileName) && !needed.has(fileName));
  for (const copy of leaving) {
    await drive.trash(copy.driveFileId);
    const json = listed.find(({ name }) => name === manifestNameOf(copy.fileName));
    if (json) await drive.trash(json.id);
    await leavePlace(run.db, { runId: copy.id, slot }, { trashed_at: now });
  }
};

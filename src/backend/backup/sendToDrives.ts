// RF-CF-31, ADR-0048 §9 and §16: a copy already made, to the Google Drives: a new one to all of them, good once it is in one; or
// the last good one, when nothing changed since, only to those that do not have it. After it, in each Drive that took
// it, its list and the retention (tidyDrive); never in one that did not.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { arrivedIn } from "./arrivedIn";
import { noticeSafekeep } from "./copyNotices";
import { placeCopy } from "./copyPlaces";
import { alertSizeJump } from "./copyProblems";
import { endRun, type CopyRun, type RunEnd } from "./copyRun";
import type { GoodCopy } from "./lastGoodCopy";
import { DrivesFailed, onEachDrive, type MissedDrive, type openDrives, type ReadyDrive } from "./openDrives";
import type { PackedCopy } from "./prepareCopy";
import { keepOf, type Keep } from "./retention";
import { sendCopy, type CopyIdentity } from "./sendCopy";
import { tellMissed } from "./tellMissed";
import { tidyDrive } from "./tidyDrive";

export type OpenedDrives = Awaited<ReturnType<typeof openDrives>>;

export interface Making {
  settings: BackupSettingValues;
  last: GoodCopy | null;
  copy: PackedCopy;
  // The Drive where the full copy of before is no longer right: why this one is a full one.
  lostIn?: number | null;
}

interface Sending {
  settings: BackupSettingValues;
  copy: PackedCopy;
  as: CopyIdentity;
  keep: Keep;
}

interface SentCopy extends ReadyDrive {
  name: string;
  fileId: string;
}

// The same copy to each Drive.
const sendAll = async (run: CopyRun, drives: readonly ReadyDrive[], sending: Sending) =>
  onEachDrive(drives, async (ready): Promise<SentCopy> => {
    const { name, id } = await sendCopy(run, { ...ready, ...sending });
    return { ...ready, name, fileId: id };
  });

const tidyAll = async (
  run: CopyRun,
  sent: readonly SentCopy[],
  { settings, copyId }: { settings: BackupSettingValues; copyId: string },
): Promise<void> => {
  for (const { slot, drive, folder } of sent)
    await tidyDrive(run, { slot, drive, folderId: folder.folderId, settings, lastId: copyId });
};

// RF-CF-34: it says why it is a full one when an incremental one was due.
const saidWhy = ({ lostIn = null }: Making): Partial<RunEnd> =>
  lostIn === null ? {} : { reason: "fullAgain", reason_params: JSON.stringify({ drive: lostIn }) };

// A new copy: good once it is in at least one Drive (RF-CF-31); the others are told.
export const makeNew = async (
  run: CopyRun,
  { ready, missed }: OpenedDrives,
  making: Making,
): Promise<"done"> => {
  const { settings, last, copy } = making;
  const as = { kind: run.kind, startedAt: run.startedAt };
  const keep = keepOf({ kind: run.kind, startedAt: run.startedAt.toISOString() }, settings);
  const sending = await sendAll(run, ready, { settings, copy, as, keep });
  const notSent = [...missed, ...sending.missed];
  const [first] = sending.done;
  if (!first) throw new DrivesFailed(notSent as [MissedDrive, ...MissedDrive[]]);
  for (const { slot, fileId } of sending.done) await placeCopy(run.db, { runId: run.runId, slot }, fileId);
  await arrivedIn(run, sending.done);
  const sizeBytes = copy.bytes.length;
  await endRun(run, {
    status: "done",
    file_name: first.name,
    size_bytes: sizeBytes,
    sha256: copy.sha256,
    base_name: copy.base?.name ?? null,
    ...saidWhy(making),
    keep_count: keep.keepCount,
    keep_until: keep.keepUntil,
  });
  await tellMissed(run, notSent);
  await alertSizeJump(run, { settings, last, copy });
  await tidyAll(run, sending.done, { settings, copyId: run.runId });
  await noticeSafekeep(run, run.kind);
  return "done";
};

// Nothing changed since the last good copy: it goes only to the Drives that do not have it, as itself, so nothing is twice.
export const completeLast = async (
  run: CopyRun,
  { ready, missed }: OpenedDrives,
  { settings, last, copy }: Making & { last: GoodCopy },
): Promise<"unchanged"> => {
  const as = { kind: last.kind, startedAt: new Date(last.startedAt) };
  const keep = { keepCount: last.keepCount, keepUntil: last.keepUntil };
  const sending = await sendAll(run, ready, { settings, copy, as, keep });
  for (const { slot, fileId } of sending.done) await placeCopy(run.db, { runId: last.id, slot }, fileId);
  await arrivedIn(run, sending.done);
  await endRun(run, { status: "unchanged" });
  await tellMissed(run, [...missed, ...sending.missed]);
  await tidyAll(run, sending.done, { settings, copyId: last.id });
  return "unchanged";
};

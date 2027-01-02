// RF-CF-31, ADR-0048 §16: every connected Google Drive, opened for one copy: each with its own token, folder and mark (§2, capa
// 3). One that fails does not stop the others: it is left with its reason.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { secretsDirOf } from "@backend/app/secretFiles";
import type { CopyRun } from "./copyRun";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import { openDrive } from "./drive/openDrive";
import { mayKeepCopies } from "./driveAccount";
import { connectedSlots, driveRowOf, tokenNameOf } from "./drives";
import { checkedFolder, type CopyFolder } from "./sendCopy";
import type { StopReason } from "./stoppedAnomaly";

export interface ReadyDrive {
  slot: number;
  drive: DriveClient;
  folder: CopyFolder;
}

export interface MissedDrive {
  slot: number;
  reason: StopReason;
}

// None of them took the copy; the first one's reason is the copy's.
export class DrivesFailed extends Error {
  readonly missed: readonly [MissedDrive, ...MissedDrive[]];

  constructor(missed: DrivesFailed["missed"]) {
    super("No Google Drive took the copy.");
    this.name = "DrivesFailed";
    this.missed = missed;
  }
}

const reasonOf = (error: unknown): StopReason => {
  if (error instanceof DriveError) return error.reason;
  console.error("A backup copy failed on one Google Drive:", error);
  return "copyFailed";
};

// What goes on each Drive, one after the other; what one fails at is its own.
export const onEachDrive = async <In extends { slot: number }, Out>(
  drives: readonly In[],
  act: (drive: In) => Promise<Out>,
): Promise<{ done: Out[]; missed: MissedDrive[] }> => {
  const done: Out[] = [];
  const missed: MissedDrive[] = [];
  for (const drive of drives) {
    try {
      done.push(await act(drive));
    } catch (error) {
      missed.push({ slot: drive.slot, reason: reasonOf(error) });
    }
  }
  return { done, missed };
};

export interface OpenedDrives {
  ready: ReadyDrive[];
  missed: MissedDrive[];
}

const openOne = async (run: CopyRun, settings: BackupSettingValues, slot: number): Promise<ReadyDrive> => {
  const row = await driveRowOf(run.db, slot);
  if (row?.userId && !(await mayKeepCopies(run.db, row.userId))) throw new DriveError("accountOut");
  const { google, env, filesDir } = run;
  const drive = await openDrive({
    ...google,
    settings,
    env,
    secretsDir: secretsDirOf(filesDir),
    token: tokenNameOf(slot),
  });
  return { slot, drive, folder: await checkedFolder(run, { drive, row }) };
};

export const openDrives = async (run: CopyRun, settings: BackupSettingValues): Promise<OpenedDrives> => {
  const slots = await connectedSlots(run.filesDir);
  if (slots.length === 0) throw new DriveError("notConnected");
  const drives = slots.map((slot) => ({ slot }));
  const { done, missed } = await onEachDrive(drives, ({ slot }) => openOne(run, settings, slot));
  const [first, ...rest] = missed;
  if (first && done.length === 0) throw new DrivesFailed([first, ...rest]);
  return { ready: done, missed };
};

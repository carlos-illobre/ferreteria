// RF-CF-34, RF-CF-13, ADR-0048 §18: after each good copy, in each Google Drive: every incremental one kept there has its full one beside it, as it
// was sent; if not, they do not count any more (loseIncrementals) and go to Drive's trash, where the full one may be too: brought back
// together, for 30 days, they serve; left there, they would stay for ever, with the files they need. One a list does not show yet is asked
// for by its id or, when this server does not know it (after a restore), by its name.
import { groupBy } from "@shared/arrays/groupBy";
import { copyNameOf, isIncremental, manifestNameOf } from "./copyNames";
import type { CopyRun } from "./copyRun";
import type { DriveFile } from "./drive/driveFile";
import type { ListedCopies } from "./driveCopies";
import { keptCopies } from "./keptCopies";
import { loseIncrementals } from "./loseIncrementals";

interface Needed {
  name: string;
  sha256: string | undefined;
}

const isAsSent = (file: DriveFile, { sha256 }: Needed): boolean => (file.sha256Checksum ?? sha256) === sha256;

// Not in the list: by its id, if this server knows it, or by its name.
const isHidden = async (
  run: CopyRun,
  { slot, drive, folderId }: ListedCopies,
  needed: Needed,
): Promise<boolean> => {
  const { name } = needed;
  const full = (await keptCopies(run.db)).find((copy) => copy.slot === slot && copy.fileName === name);
  if (full && (await drive.isThere(full.driveFileId, folderId))) return true;
  for (const id of await drive.filesNamed(name, folderId))
    if (isAsSent(await drive.file(id), needed)) return true;
  return false;
};

const isSound = async (run: CopyRun, folder: ListedCopies, needed: Needed): Promise<boolean> => {
  const file = folder.listed.find(({ name }) => name === needed.name);
  return file ? isAsSent(file, needed) : isHidden(run, folder, needed);
};

// The ones that need the same full one.
const trashThem = async ({ listed, drive }: ListedCopies, orphans: readonly DriveFile[]): Promise<void> => {
  const going = new Set(orphans.flatMap(({ name }) => [name, manifestNameOf(name)]));
  for (const { id } of listed.filter(({ name }) => going.has(name))) await drive.trash(id);
};

export const checkFulls = async (run: CopyRun, folder: ListedCopies): Promise<void> => {
  const incrementals = folder.listed.filter(
    ({ name }) => isIncremental(name) && copyNameOf(run.target, name) !== null,
  );
  const byFull = groupBy(incrementals, ({ appProperties }) => String(appProperties["base"]));
  for (const [baseName, those] of byFull) {
    const sha256 = those[0]?.appProperties["baseSha256"];
    if (await isSound(run, folder, { name: baseName, sha256 })) continue;
    await loseIncrementals(run, { slot: folder.slot, baseName });
    await trashThem(folder, those);
  }
};

// RF-CF-34, RF-CF-13, ADR-0048 §18: after each good copy, in each Google Drive: every incremental one kept there has its full one beside it, as it
// was sent; if not, they do not count any more (loseIncrementals). One a list does not show yet is asked for by its id.
import type { CopyRun } from "./copyRun";
import type { ListedCopies } from "./driveCopies";
import { keptCopies } from "./keptCopies";
import { loseIncrementals } from "./loseIncrementals";

const isSound = async (
  run: CopyRun,
  { slot, listed, drive, folderId }: ListedCopies,
  name: string,
): Promise<boolean> => {
  const full = (await keptCopies(run.db)).find((copy) => copy.slot === slot && copy.fileName === name);
  const file = listed.find((one) => one.name === name);
  if (!full) return false;
  if (!file) return drive.isThere(full.driveFileId, folderId);
  return (file.sha256Checksum ?? full.sha256) === full.sha256;
};

export const checkFulls = async (run: CopyRun, listed: ListedCopies): Promise<void> => {
  const { slot } = listed;
  const needed = (await keptCopies(run.db))
    .filter((copy) => copy.slot === slot)
    .flatMap(({ baseName }) => baseName ?? []);
  for (const baseName of new Set(needed))
    if (!(await isSound(run, listed, baseName))) await loseIncrementals(run, { slot, baseName });
};

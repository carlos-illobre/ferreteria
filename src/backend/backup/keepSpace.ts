// RF-CF-12, RF-CF-31: what is free in a Google Drive, for the screen: after its copy, and again after the files that go with it.
import type { CopyRun } from "./copyRun";

export const keepSpace = async (
  run: CopyRun,
  slot: number,
  { usedBytes, limitBytes }: { usedBytes: number; limitBytes: number | null },
): Promise<void> => {
  const seen = {
    free_bytes: limitBytes === null ? null : Math.max(0, limitBytes - usedBytes),
    seen_at: run.clock().toISOString(),
  };
  await run.db
    .insertInto("backup_drive_space")
    .values({ slot, files_pending: null, files_reason: null, ...seen })
    .onConflict((conflict) => conflict.column("slot").doUpdateSet(seen))
    .execute();
};

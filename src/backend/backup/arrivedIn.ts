// RF-CF-31, ADR-0048 §16: a Google Drive that took a copy, or already had the last one, is up to date from now: whatever it missed before is
// over, also when the copy it got is one of an earlier hour.
import type { CopyRun } from "./copyRun";

export const arrivedIn = async (run: CopyRun, drives: readonly { slot: number }[]): Promise<void> => {
  const arrived_at = run.clock().toISOString();
  for (const { slot } of drives)
    await run.db
      .insertInto("backup_drive_space")
      .values({
        ...{ slot, free_bytes: null, seen_at: arrived_at, arrived_at },
        ...{ files_pending: null, files_reason: null },
      })
      .onConflict((conflict) => conflict.column("slot").doUpdateSet({ arrived_at }))
      .execute();
};

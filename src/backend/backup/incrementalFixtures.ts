// Tests only (RF-CF-34): the incremental copies chosen, or not, with three frequent ones kept.
import type { CopyBench } from "./copyFixtures";

export const chooseIncremental = async ({ db }: CopyBench, isOn: 0 | 1 = 1): Promise<void> => {
  const updated_at = "2026-12-16T12:00:00.000Z";
  for (const [id, value] of [
    ["backupIncremental", isOn],
    ["backupKeepFrequent", 3],
  ] as const) {
    const row = { value_e4: value * 10_000, updated_at };
    await db
      .insertInto("param")
      .values({ id, ...row })
      .onConflict((conflict) => conflict.column("id").doUpdateSet(row))
      .execute();
  }
};

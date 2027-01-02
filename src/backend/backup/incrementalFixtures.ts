// Tests only (RF-CF-34): the incremental copies chosen, or not, with three frequent ones kept; copies made at an hour with something new;
// and what each Drive has.
import { addSupplier, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { restoreWith } from "./restoreFixtures";
import { runCopy } from "./runCopy";
import { twoDrives, type TwoDrives } from "./severalDrivesFixtures";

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

export const names = (files: FakeDriveFile[]): string[] =>
  files.flatMap(({ name }) => /T(\d{4}Z-\w+\.(?:db|inc))\.gz$/.exec(name)?.[1] ?? []).sort();

export const copyNewAt = async (
  bench: CopyBench,
  when: string,
  request: "frequent" | "manual" = "frequent",
): Promise<string> => {
  bench.setNow(`2026-12-${when}:00.000Z`);
  await addSupplier(bench, when);
  return runCopy(bench.context, request);
};

// A full one and two incremental ones after it.
// In both Google Drives.
export const incrementalWorld = async (): Promise<TwoDrives> => {
  const bench = await twoDrives();
  await chooseIncremental(bench);
  for (const when of ["16T13:00", "16T15:00", "16T17:00"]) await copyNewAt(bench, when);
  return bench;
};
export const fullOf = (files: FakeDriveFile[]): FakeDriveFile =>
  files.find(({ name }) => name.endsWith(".db.gz")) as FakeDriveFile;
// The hours of the copies offered to restore.
export const wholes = async (bench: TwoDrives): Promise<string[]> =>
  (await restoreWith(bench, ["lista"])).lines.flatMap(
    (line) => /T(\d{4})Z-\w+\.db\.gz/.exec(line)?.[1] ?? [],
  );

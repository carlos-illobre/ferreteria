// Tests only (RF-CF-32, RF-CF-34): more steps of the random walk (filesWalkSteps): the incremental copies, what somebody does by hand in a Google Drive
// and what makes the server forget what it knew.
import type { Kysely } from "kysely";
import { expect } from "vitest";
import type { Database } from "@backend/db/schema";
import { photo } from "./copyFilesFixtures";
import type { FakeDrive } from "./drive/driveFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { anyDrive, copyOf, newPhoto, well, type Steps, type Walk } from "./filesWalkSteps";
import { chooseIncremental } from "./incrementalFixtures";
import { localBase } from "./localBase";
import { tableKinds } from "./tableKinds";

const emptyTechnical = async (db: Kysely<Database>): Promise<void> => {
  const kept = ["session", "passkey", "server_run", "database_id", "sure_clock"];
  for (const [table, kind] of Object.entries(tableKinds))
    if (kind === "technical" && !kept.includes(table)) await db.deleteFrom(table as "backup_run").execute();
};

// RF-CF-34: with the incremental ones, chosen or not at any moment.
const anyFull = (walk: Walk, drive: FakeDrive): FakeDriveFile[] => {
  const fulls = [...drive.files.values()].filter(({ name, trashed }) => name.endsWith(".db.gz") && !trashed);
  const at = walk.random(Math.max(1, fulls.length));
  return fulls.slice(at, at + 1);
};

const changedCopy = async (walk: Walk): Promise<string> => {
  await newPhoto(walk);
  return copyOf("frequent")(walk);
};

// RF-CF-31: a Drive that does not answer when asked for its full ones never stops the copy to the other one, which is well.
const unanswered = async (walk: Walk): Promise<void> => {
  well(walk);
  walk.silent.add(anyDrive(walk));
  const outcome = await changedCopy(walk).finally(() => walk.silent.clear());
  expect([walk.isCalm, outcome]).not.toEqual([true, "failed"]);
};

export const incrementalSteps: Steps = {
  "a copy with something new": changedCopy,
  "one more": changedCopy,
  "and one more": changedCopy,
  "and another": changedCopy,
  "and the last": changedCopy,
  "incremental ones": (walk) => chooseIncremental(walk, 1),
  "incremental ones again": (walk) => chooseIncremental(walk, 1),
  "incremental ones, once more": (walk) => chooseIncremental(walk, 1),
  "full ones": (walk) => chooseIncremental(walk, 0),
  "a full one not answered": unanswered,
  "the full one on the server is lost": (walk) => localBase.forget(walk.context.filesDir),
};

// Somebody, by hand, in a Drive.
export const handSteps: Steps = {
  "a full one deleted by hand": async (walk) => {
    const drive = anyDrive(walk);
    for (const { id } of anyFull(walk, drive)) drive.files.delete(id);
  },
  "a full one changed by hand": async (walk) => {
    for (const full of anyFull(walk, anyDrive(walk))) full.bytes = Buffer.from("cambiada");
  },
};

// What makes the server forget what it noted: with these, little may go to the trash.
export const forgettingSteps: Steps = {
  // The database of some other day, and nothing the server knew by itself.
  "a restore": async (walk) => {
    await (walk.random(3) === 0 ? photo(walk, null) : newPhoto(walk));
    await emptyTechnical(walk.db);
  },
  "what it knew, lost": (walk) => emptyTechnical(walk.db),
  // The second one's rows start again, as with an account that comes back.
  "connected late": async (walk) => {
    for (const table of [
      "backup_drive_copy",
      "backup_drive_file",
      "backup_drive_noted",
      "backup_drive_space",
    ] as const)
      await walk.db.deleteFrom(table).where("slot", "=", 2).execute();
  },
};

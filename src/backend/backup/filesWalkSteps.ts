// Tests only (RF-CF-32): a server with two invented Google Drives that goes through a random list of things, always the same for a
// seed: copies, photos put and taken, a Drive that is full, slow or does not answer, restores, a Drive connected late.
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { Kysely } from "kysely";
import { vi } from "vitest";
import type { Database } from "@backend/db/schema";
import { securityLimits } from "@shared/security/securityLimits";
import { copyWithFiles, filesWorld, photo } from "./copyFilesFixtures";
import type { FakeDrive } from "./drive/driveFixtures";
import type { TwoDrives } from "./severalDrivesFixtures";
import { walkGoogle, type WalkGoogle } from "./filesWalkGoogle";
import { tableKinds } from "./tableKinds";

// mulberry32: a sequence for each seed.
export const randomOf = (seed: number): ((below: number) => number) => {
  let state = seed;
  return (below) => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) % below;
  };
};

export interface Walk extends TwoDrives, WalkGoogle {
  minute: number;
  forgets: boolean;
  random: (below: number) => number;
  done: string[];
  // The files have no time to go.
  isSlow: boolean;
}

const emptyTechnical = async (db: Kysely<Database>): Promise<void> => {
  const kept = ["session", "passkey", "server_run", "database_id", "sure_clock"];
  for (const [table, kind] of Object.entries(tableKinds))
    if (kind === "technical" && !kept.includes(table)) await db.deleteFrom(table as "backup_run").execute();
};

export const copyOf =
  (request: "manual" | "frequent") =>
  async (walk: Walk): Promise<string> => {
    walk.minute += 30 + walk.random(180);
    const at = new Date(Date.parse("2026-12-16T12:00:30.000Z") + walk.minute * 60_000).toISOString();
    const time = vi.spyOn(securityLimits, "backupFilesMinutes", "get");
    time.mockReturnValue((walk.isSlow ? -1 : 30) as never);
    return copyWithFiles(walk, at, request).finally(() => time.mockRestore());
  };

// One never seen, or one of before.
const newPhoto = (walk: Walk): Promise<void> =>
  photo(walk, walk.random(4) === 0 ? "foto uno" : `foto ${walk.done.length}`);

const anyDrive = (walk: Walk): FakeDrive => (walk.random(2) === 0 ? walk.drive : walk.second);

export const well = (walk: Walk): void => {
  walk.drive.full = walk.second.full = false;
  walk.refusing.clear();
  walk.isSlow = false;
};

// What it takes to see them all: the ones with a copy, more often.
export const steps: Record<string, (walk: Walk) => Promise<unknown>> = {
  copy: copyOf("frequent"),
  "copy again": copyOf("frequent"),
  "and again": copyOf("frequent"),
  "copy by hand": copyOf("manual"),
  "another photo": (walk) => newPhoto(walk),
  "one more photo": (walk) => newPhoto(walk),
  "no photo": (walk) => photo(walk, null),
  // Of two, one, both or none.
  "a full Drive": async (walk) => void (anyDrive(walk).full = true),
  "refuses the copies": async (walk) => void walk.refusing.add(anyDrive(walk)),
  "well again": async (walk) => well(walk),
  "does not answer": async (walk) =>
    anyDrive(walk).fail("network", {
      times: 1 + walk.random(5),
      on: String(["oauth2", "files", "upload"][walk.random(3)]),
    }),
  "no time for the files": async (walk) => void (walk.isSlow = true),
  // The next list does not show yet the last file that got there.
  "an old list": async (walk) => void (walk.old.isNext = true),
  "gone from the server": async ({ context }) => {
    const [name] = readdirSync(context.filesDir).filter((file) => file.endsWith(".webp"));
    if (name) rmSync(join(context.filesDir, name));
  },
};

// What makes the server forget what it noted: with these, little may go to the trash.
export const forgettingSteps: typeof steps = {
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

export const startWalk = async (seed: number): Promise<Walk> => {
  const bench = await filesWorld();
  // More copies kept than the tests' installation keeps: what an old one needs is what may be lost.
  const updated_at = "2026-12-16T12:00:00.000Z";
  for (const [id, kept] of Object.entries({ backupKeepFrequent: 5, backupKeepManual: 3 }))
    await bench.db
      .insertInto("param")
      .values({ id: id as "backupKeepFrequent", value_e4: kept * 10_000, updated_at })
      .execute();
  const start = { forgets: seed % 3 === 0, minute: 0, random: randomOf(seed), done: [], isSlow: false };
  const walk = { ...bench, ...walkGoogle(bench), ...start };
  await copyOf("frequent")(walk);
  return walk;
};

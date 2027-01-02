// Tests only (RF-CF-32): a server with two invented Google Drives that goes through a random list of things, always the same for a
// seed: copies, photos put and taken, a Drive that is full, slow or does not answer, restores, a Drive connected late.
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { vi } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { copyWithFiles, filesWorld, photo } from "./copyFilesFixtures";
import type { FakeDrive } from "./drive/driveFixtures";
import type { TwoDrives } from "./severalDrivesFixtures";
import { chooseIncremental } from "./incrementalFixtures";
import { walkGoogle, type WalkGoogle } from "./filesWalkGoogle";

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
  // Somebody touches the copies by hand.
  isTouched: boolean;
  // Google almost never fails.
  isCalm: boolean;
  // This step made a good copy.
  hasNew: boolean;
  random: (below: number) => number;
  done: string[];
  // The files have no time to go.
  isSlow: boolean;
}

export const copyOf =
  (request: "manual" | "frequent") =>
  async (walk: Walk): Promise<string> => {
    walk.minute += 30 + walk.random(180);
    const at = new Date(Date.parse("2026-12-16T12:00:30.000Z") + walk.minute * 60_000).toISOString();
    const time = vi.spyOn(securityLimits, "backupFilesMinutes", "get");
    time.mockReturnValue((walk.isSlow ? -1 : 30) as never);
    const outcome = await copyWithFiles(walk, at, request).finally(() => time.mockRestore());
    walk.hasNew = outcome === "done";
    return outcome;
  };

// One never seen, or one of before.
export const newPhoto = (walk: Walk): Promise<void> =>
  photo(walk, walk.random(4) === 0 ? "foto uno" : `foto ${walk.done.length}`);

export const anyDrive = (walk: Walk): FakeDrive => (walk.random(2) === 0 ? walk.drive : walk.second);

export const well = (walk: Walk): void => {
  walk.drive.full = walk.second.full = false;
  walk.refusing.clear();
  walk.isSlow = false;
};

// What it takes to see them all: the ones with a copy, more often.
export type Steps = Record<string, (walk: Walk) => Promise<unknown>>;

export const steps: Steps = {
  copy: copyOf("frequent"),
  "copy again": copyOf("frequent"),
  "and again": copyOf("frequent"),
  "copy by hand": copyOf("manual"),
  "another photo": (walk) => newPhoto(walk),
  "one more photo": (walk) => newPhoto(walk),
  "no photo": (walk) => photo(walk, null),
};

// What fails at Google: with these, few copies get to both, and fewer are incremental.
export const troubleSteps: Steps = {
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
    const images = readdirSync(context.filesDir).filter((file) => file.endsWith(".webp"));
    for (const name of images.slice(0, 1)) rmSync(join(context.filesDir, name));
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
  const start = {
    forgets: seed % 3 === 0,
    isTouched: seed % 4 === 1,
    isCalm: seed % 2 === 1,
    minute: 0,
    random: randomOf(seed),
    done: [],
    isSlow: false,
    hasNew: false,
  };
  const walk = { ...bench, ...walkGoogle(bench), ...start };
  if (walk.isCalm) await chooseIncremental(walk, 1);
  await copyOf("frequent")(walk);
  return walk;
};

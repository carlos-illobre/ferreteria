// RF-CF-33, ADR-0048 §20: whatever happens, and in any order, with copies recovered and gone back from: every file that the database in
// use or one of before names, and that was there, is still there.
import { existsSync, readdirSync, utimesSync } from "node:fs";
import { join } from "node:path";
import type { Kysely } from "kysely";
import { afterEach, expect, it, vi } from "vitest";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { featureModules } from "@backend/app/featureModules";
import { serverRestart } from "@backend/app/serverRestart";
import { knownClock } from "@backend/app/sureClockFixtures";
import { dailyTask as unusedImages } from "@backend/daily/unusedImages";
import { openDatabase } from "@backend/db/dialect";
import { filesOfDatabase } from "@backend/db/filesOfDatabase";
import type { Database } from "@backend/db/schema";
import { deleteBefore } from "./befores";
import { fileOf, nameSheet } from "./copyFilesFixtures";
import { randomOf } from "./filesWalkSteps";
import {
  confirm,
  endRecovering,
  prepare,
  recoverBench,
  startAgain,
  type RecoverBench,
} from "./recoverFixtures";
import { recovery } from "./recovery";
import { runCopy } from "./runCopy";

vi.mock("./freeSpace", () => ({
  freeSpacePercent: async () => 50,
  diskBytes: async () => ({ freeBytes: 50e9, totalBytes: 100e9 }),
}));
afterEach(endRecovering);

interface Walk {
  bench: RecoverBench;
  db: Kysely<Database>;
  random: (below: number) => number;
  minute: number;
  seen: Set<string>;
  done: string[];
}

const later = (walk: Walk): void => {
  walk.minute += 1 + walk.random(90);
  walk.bench.setNow(new Date(Date.parse("2026-12-16T18:00:00.000Z") + walk.minute * 60_000).toISOString());
};

const old = new Date("2026-12-01T12:00:00.000Z");
const newFile = ({ bench, done }: Walk, kind: string): string => {
  const hash = fileOf(bench, `archivo ${done.length} ${kind}`, kind);
  utimesSync(join(bench.context.filesDir, `${hash}.${kind}`), old, old);
  return hash;
};

const setLogo = async (walk: Walk, hash: string | null): Promise<void> => {
  const before = await walk.db
    .selectFrom("customer")
    .select("logo_hash")
    .where("id", "=", "c")
    .executeTakeFirst();
  const row = {
    ...{ id: "c", name: "Cliente de prueba", description: "", logo_hash: hash, invoice_type: "B" as const },
    ...{ cuit: null, can_use_account: 0 as const, blocked_at: null, created_at: "2026-12-16T17:00:00.000Z" },
  };
  await walk.db
    .insertInto("customer")
    .values(row)
    .onConflict((conflict) => conflict.column("id").doUpdateSet({ logo_hash: hash }))
    .execute();
  await deleteUnusedImages(walk.db, walk.bench.context.filesDir, [before?.logo_hash ?? null]);
};

const befores = ({ bench }: Walk): string[] =>
  readdirSync(bench.dataDir).filter((name) => /\.before-\d{8}T\d{6}Z$/.test(name));

// Prepares it and, sometimes after something else, recovers it: the server ends and starts.
const recover = async (walk: Walk, id: string): Promise<void> => {
  await prepare(walk.bench, id);
  if (walk.random(2) === 0) await setLogo(walk, newFile(walk, "webp"));
  for (let time = 0; time < 2 && recovery.state().stage === "ready"; time += 1) await confirm(walk.bench, id);
  const db = await startAgain(walk.bench);
  recovery.failed("");
  walk.db = db;
  const { c } = walk.bench;
  walk.bench = {
    ...walk.bench,
    db,
    context: { ...walk.bench.context, db },
    c: { var: { ...c.var, db } } as unknown as RecoverBench["c"],
  };
  serverRestart.use({ close: () => db.destroy(), exit: () => undefined });
};

const steps: Record<string, (walk: Walk) => Promise<unknown>> = {
  "a new logo": (walk) => setLogo(walk, newFile(walk, "webp")),
  "no logo": (walk) => setLogo(walk, null),
  "a new sheet": async (walk) => {
    await walk.db.deleteFrom("supplier_sheet").execute();
    await nameSheet(walk.db, newFile(walk, "csv"), null);
  },
  "the cleaners": async ({ db, bench }) => {
    const start = { db, clock: bench.context.clock, filesDir: bench.context.filesDir };
    await knownClock(db, bench.context.clock().toISOString());
    await featureModules.onStart["../lists/onStart.ts"]?.onStart(start);
    await unusedImages(start);
  },
  "a copy": ({ bench }) => runCopy(bench.context, "manual"),
  "recover the first copy": (walk) => recover(walk, walk.bench.copyId),
  "go back": async (walk) => {
    const [id] = befores(walk).slice(-1);
    if (id) await recover(walk, id);
  },
  "delete one of before": async (walk) => {
    const [id] = befores(walk);
    const { dbFile, context } = walk.bench;
    if (id) await deleteBefore({ db: walk.db, dbFile, filesDir: context.filesDir }, id);
  },
};

const lostIn = async (walk: Walk): Promise<string[]> => {
  const { dataDir, context } = walk.bench;
  const { filesDir } = context;
  const files = [walk.bench.dbFile, ...befores(walk).map((name) => join(dataDir, name))];
  const lost: string[] = [];
  for (const name of readdirSync(filesDir)) walk.seen.add(name);
  for (const file of files) {
    const db = openDatabase(file);
    const names = await filesOfDatabase(db).finally(() => db.destroy());
    lost.push(...[...names].filter((name) => walk.seen.has(name) && !existsSync(join(filesDir, name))));
  }
  return lost;
};

it.each([1, 2, 3, 4])(
  "RF-CF-33: a random walk (%i) never loses a file some database names",
  async (seed) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bench = await recoverBench();
    const walk: Walk = { bench, db: bench.db, random: randomOf(seed), minute: 0, seen: new Set(), done: [] };
    const names = Object.keys(steps);
    for (let step = 0; step < 35; step += 1) {
      later(walk);
      const name = String(names[walk.random(names.length)]);
      walk.done.push(name);
      await steps[name]?.(walk);
      expect({ done: walk.done, lost: await lostIn(walk) }).toEqual({ done: walk.done, lost: [] });
    }
    await walk.db.destroy();
  },
  60_000,
);

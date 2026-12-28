// RNF-27, ADR-0026 §7: the daily sweep of the images uploaded and never used (ADR-0037: once a day, no timer).
import { readdirSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ranEveryDay } from "@backend/app/daysRunFixtures";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { dailyTask } from "./unusedImages";

const now = new Date("2026-12-16T15:00:00.000Z");
const hoursAgo = (hours: number): Date => new Date(now.getTime() - hours * 60 * 60 * 1000);

const stored = (filesDir: string, name: string, hours: number): void => {
  const path = join(filesDir, name);
  writeFileSync(path, "file");
  utimesSync(path, hoursAgo(hours), hoursAgo(hours));
};

const sweep = ({ db, filesDir }: TestApp): Promise<void> => dailyTask({ db, clock: () => now, filesDir });

describe("unused images (daily)", () => {
  it.each([
    ["the clock ahead (S4 SRV-15)", "2026-12-14T15:00:00.000Z"],
    ["a restored copy, or a new database", null],
  ])("RNF-27: %s deletes none that day; the next one, yes", async (_, lastRun) => {
    const app = await seededApp();
    stored(app.filesDir, `${"a".repeat(64)}.webp`, 25);
    if (lastRun) await ranEveryDay(app.db, lastRun);
    await sweep(app);
    expect(readdirSync(app.filesDir)).toHaveLength(1);
    await ranEveryDay(app.db, now.toISOString(), 1);
    await sweep(app);
    expect(readdirSync(app.filesDir)).toEqual([]);
  });

  it("RNF-27: an image uploaded more than a day ago that no row names is deleted; the others stay", async () => {
    const app = await seededApp();
    const [unused, recent, photo, sheet] = ["a", "b", "c", "d"].map((char) => char.repeat(64));
    stored(app.filesDir, `${unused}.webp`, 25);
    stored(app.filesDir, `${recent}.webp`, 23);
    stored(app.filesDir, `${photo}.webp`, 48);
    stored(app.filesDir, `${sheet}.csv`, 48);
    await app.db
      .updateTable("product")
      .set({ photo_hash: photo as string })
      .where("id", "=", commonIds.products.tape)
      .execute();
    await ranEveryDay(app.db, now.toISOString(), 1);
    await sweep(app);
    expect(readdirSync(app.filesDir).sort()).toEqual(
      [`${recent}.webp`, `${photo}.webp`, `${sheet}.csv`].sort(),
    );
  });
});

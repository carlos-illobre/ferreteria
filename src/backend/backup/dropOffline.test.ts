// RF-CF-23, ADR-0060 §5: a copy of production restored in preproduction arrives without anything of what was sold without
// internet that could still be recorded; production, restored, keeps it all.
import { expect, it } from "vitest";
import { openAnomaly } from "@backend/app/openAnomaly";
import { broughtFrom, installedAs, prepare } from "./broughtFixtures";
import type { CopyBench } from "./copyFixtures";
import { copyWithPeople, created_at } from "./restoreAccessFixtures";
import { openReady } from "./restoreFixtures";

const keepOne = async ({ db }: CopyBench): Promise<void> => {
  const key = { user_id: "x", sign_in: "s", secret: "s", created_at, last_done_at: null, closed_at: null };
  await db
    .insertInto("offline_key")
    .values({ id: "k", ...key })
    .execute();
  await db
    .insertInto("offline_entry")
    .values({
      ...{ key_id: "k", position: 1, operation_id: null, print: "p" },
      ...{ result: "review", answer: "null", arrived_at: created_at },
    })
    .execute();
  await db
    .insertInto("offline_review")
    .values({
      ...{ id: "r", user_id: "x", operation: "null", done_at: created_at, is_exact: 1, reasons: "[]" },
      ...{ arrived_at: created_at, decided_at: null, decision: null },
    })
    .execute();
  const data = { reviewId: "r", reasons: [], doneAt: created_at, facts: [] };
  const about = { subject: "x", originId: null, userId: null, now: new Date(created_at) };
  await openAnomaly(db, { ...about, type: "offlineForReview", key: "r", data });
};

const tables = ["offline_key", "offline_entry", "offline_review", "anomaly"] as const;

const countsIn = async (bench: CopyBench): Promise<number[]> => {
  const ready = openReady(bench);
  const counts: number[] = [];
  for (const table of tables) counts.push((await ready.selectFrom(table).selectAll().execute()).length);
  await ready.destroy();
  return counts;
};

it("RF-CF-23: nothing of it in preproduction; everything in production", async () => {
  const live = await installedAs("produccion");
  await keepOne(live);
  await copyWithPeople(live);
  const file = await broughtFrom(live);
  const pre = await installedAs("preproduccion");
  expect((await prepare(pre, file)).status).toBe(0);
  expect(await countsIn(pre)).toEqual([0, 0, 0, 0]);
  expect((await prepare(live, file)).status).toBe(0);
  expect(await countsIn(live)).toEqual([1, 1, 1, 1]);
});

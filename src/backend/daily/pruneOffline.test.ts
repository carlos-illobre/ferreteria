// ADR-0060 §5 (ADR-0037, RNF-33): what a device kept long ago is deleted once a day, only by a clock that is sure.
import { expect, it } from "vitest";
import { knownClock } from "@backend/app/sureClockFixtures";
import { testApp } from "@backend/app/testApp";
import { dailyTask } from "./pruneOffline";

const now = "2026-12-16T15:00:00.000Z";

const keyOf = (id: string, created_at: string) => ({
  ...{ id, user_id: "x", sign_in: id, secret: "s", created_at, last_done_at: null, closed_at: null },
});

it.each([
  ["a clock that is sure", now, ["recent"]],
  ["one gone ahead", "2026-01-16T15:00:00.000Z", ["old", "recent"]],
  ["a new or a restored database", null, ["old", "recent"]],
])("OQ-5: with %s", async (_, lastSeen, expected) => {
  const { db, filesDir } = await testApp();
  if (lastSeen) await knownClock(db, lastSeen);
  await db
    .insertInto("offline_key")
    .values([keyOf("old", "2026-06-01T12:00:00.000Z"), keyOf("recent", "2026-07-01T12:00:00.000Z")])
    .execute();
  await dailyTask({ db, filesDir, clock: () => new Date(now) });
  const left = await db.selectFrom("offline_key").select("id").orderBy("id").execute();
  expect(left.map(({ id }) => id)).toEqual(expected);
});

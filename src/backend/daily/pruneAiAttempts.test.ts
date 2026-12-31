// RF-CF-29 (ADR-0037, RNF-33): the attempts to read a photo are kept a year, and go only by a clock that is sure.
import { expect, it } from "vitest";
import { knownClock } from "@backend/app/sureClockFixtures";
import { testApp } from "@backend/app/testApp";
import { dailyTask } from "./pruneAiAttempts";

const now = "2026-12-16T15:00:00.000Z";

const attempt = (id: string, created_at: string) => ({
  ...{
    id,
    photo_key: id,
    provider: "google",
    model: "gemini-3.5-flash-lite",
    plan: "free" as const,
    kind: "invoice" as const,
  },
  ...{ outcome: "read" as const, is_automatic: 0 as const, duration_ms: 1 },
  ...{ input_tokens: 0, output_tokens: 0, cost_usd_e6: 0, ended: null, created_at },
});

it.each([
  ["a clock that is sure", now, ["kept"]],
  ["a new or a restored database", null, ["kept", "old"]],
])("RF-CF-29: with %s", async (_, lastSeen, expected) => {
  const { db, filesDir } = await testApp();
  if (lastSeen) await knownClock(db, lastSeen);
  await db
    .insertInto("ai_attempt")
    .values([attempt("old", "2025-12-16T14:59:59.000Z"), attempt("kept", "2025-12-16T15:00:00.000Z")])
    .execute();
  await dailyTask({ db, filesDir, clock: () => new Date(now) });
  const left = await db.selectFrom("ai_attempt").select("id").orderBy("id").execute();
  expect(left.map(({ id }) => id)).toEqual(expected);
});

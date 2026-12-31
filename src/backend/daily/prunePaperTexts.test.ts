// RF-VE-17 (ADR-0037, RNF-33): what was remembered of the notebook's texts is forgotten two years after its last use, only by a clock that
// is sure; and past the most kept, the ones used longest ago.
import { expect, it, vi } from "vitest";
import { knownClock } from "@backend/app/sureClockFixtures";
import { seededApp } from "@backend/app/seededApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { securityLimits } from "@shared/security/securityLimits";
import { dailyTask } from "./prunePaperTexts";

const now = "2026-12-16T15:00:00.000Z";

const left = async (days: Record<string, string>, lastSeen: string | null): Promise<string[]> => {
  const { db, filesDir } = await seededApp();
  if (lastSeen) await knownClock(db, lastSeen);
  const rows = Object.entries(days).map(([text, last_day]) => ({
    ...{ text, product_id: commonIds.products.tape, times: 1, last_day },
  }));
  await db.insertInto("paper_text").values(rows).execute();
  await dailyTask({ db, filesDir, clock: () => new Date(now) });
  const texts = await db.selectFrom("paper_text").select("text").orderBy("text").execute();
  return texts.map(({ text }) => text);
};

it.each([
  ["a clock that is sure", now, ["kept"]],
  ["a new or a restored database", null, ["kept", "old"]],
])("RF-VE-17: with %s", async (_, lastSeen, expected) => {
  expect(await left({ old: "2024-12-15", kept: "2024-12-16" }, lastSeen)).toEqual(expected);
});

it("RF-VE-17 RNF-30: past the most kept, the ones used longest ago go", async () => {
  vi.spyOn(securityLimits, "paperTextsKept", "get").mockReturnValue(2 as never);
  expect(await left({ a: "2026-12-01", b: "2026-12-03", c: "2026-12-02" }, null)).toEqual(["b", "c"]);
});

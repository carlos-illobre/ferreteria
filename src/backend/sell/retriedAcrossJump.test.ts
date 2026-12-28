// RNF-33 (CLK-3), ADR-0028 §6: a sale retried after the server's clock jumped is still the same sale: its saved answer is
// forgotten only 24 hours that really passed later.
import { afterEach, describe, expect, it, vi } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { knownClock, realTime } from "@backend/app/sureClockFixtures";
import { ids, line, sale } from "./sellFixtures";

afterEach(() => vi.restoreAllMocks());

const start = Date.parse("2026-12-16T15:00:00.000Z");
const hoursAfter = (hours: number): string => new Date(start + hours * 60 * 60 * 1000).toISOString();

interface Step {
  key: string;
  // Of the clock, and of the time that really passed since the step before.
  clock: number;
  passed?: number;
}

describe("a sale retried across a jump of the clock", () => {
  it.each<[string, Step[], number]>([
    [
      "2 days ahead at the retry",
      [
        { key: "a", clock: 0 },
        { key: "a", clock: 48 },
      ],
      1,
    ],
    [
      "ahead with another sale, back, and the retry",
      [
        { key: "a", clock: 0 },
        { key: "b", clock: 48 },
        { key: "a", clock: 0.1 },
      ],
      2,
    ],
    [
      "a day that really passed: the key is free again",
      [
        { key: "a", clock: 0 },
        { key: "a", clock: 25, passed: 25 },
      ],
      2,
    ],
  ])("CLK-3: %s", async (_, steps, recorded) => {
    const time = realTime();
    const app = await seededApp();
    await knownClock(app.db, hoursAfter(0));
    for (const { key, clock, passed = 0 } of steps) {
      time.pass(passed);
      app.setNow(hoursAfter(clock));
      const response = await app.request(
        "/api/sell/charge",
        postJson(sale([line(ids.wrench)]), { "Idempotency-Key": key }),
      );
      expect(response.status).toBe(200);
    }
    expect(await app.db.selectFrom("sale").select("id").execute()).toHaveLength(recorded);
  });
});

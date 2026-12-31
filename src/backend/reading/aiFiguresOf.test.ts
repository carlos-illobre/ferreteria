// RF-CF-29: how the model in use has been going: every attempt of the last 7 and 30 days, by how it ended and by hour in
// Argentina; the photos nobody could read, the ones a person tried again, and what people corrected.
import { beforeEach, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";
import { aiFiguresOf } from "./aiFiguresOf";
import { freeLite, paidLite } from "./aiFixtures";

const now = new Date("2026-12-16T15:00:00.000Z");
let app: TestApp;

beforeEach(async () => {
  app = await testApp();
});

type Attempt = Partial<Database["ai_attempt"]> & Pick<Database["ai_attempt"], "photo_key" | "outcome">;

const noted = async (created_at: string, ...attempts: Attempt[]): Promise<void> => {
  await app.db
    .insertInto("ai_attempt")
    .values(
      attempts.map((attempt) => ({
        ...{
          id: crypto.randomUUID(),
          kind: "invoice" as const,
          provider: "google",
          ...freeLite,
          is_automatic: 0 as const,
        },
        ...{ duration_ms: 1, input_tokens: 0, output_tokens: 0, cost_usd_e6: 0, ended: null, created_at },
        ...attempt,
      })),
    )
    .execute();
};

it("RF-CF-29: with no attempt in 30 days there is nothing to say; those of another account or model do not count", async () => {
  await noted("2026-11-16T14:59:59.000Z", { photo_key: "a", outcome: "read" });
  await noted("2026-12-16T14:00:00.000Z", { photo_key: "b", outcome: "read", plan: "paid" });
  await noted("2026-12-16T14:00:00.000Z", { photo_key: "c", outcome: "read", model: "gemini-3.8-flash" });
  expect(await aiFiguresOf(app.db, freeLite, now)).toBeNull();
  expect((await aiFiguresOf(app.db, paidLite, now))?.month.attempts).toBe(1);
});

it("RF-CF-29: the two periods, why it failed, the photos and the hours", async () => {
  // 11 in the morning, today: cut, and read by the server's own second try.
  await noted(
    "2026-12-16T14:10:00.000Z",
    { photo_key: "a", outcome: "saturated" },
    { photo_key: "a", outcome: "read", is_automatic: 1, ended: "corrected" },
  );
  // 9 in the morning: a person tried again and it was read.
  await noted(
    "2026-12-15T12:10:00.000Z",
    { photo_key: "b", outcome: "timeout" },
    { photo_key: "b", outcome: "read", ended: "saved" },
    { photo_key: "c", outcome: "read", ended: "discarded" },
  );
  // Three weeks ago, never read.
  await noted(
    "2026-11-25T14:30:00.000Z",
    { photo_key: "d", outcome: "saturated" },
    { photo_key: "d", outcome: "saturated", is_automatic: 1 },
  );
  expect(await aiFiguresOf(app.db, freeLite, now)).toEqual({
    week: {
      ...{ attempts: 5, failed: 2, photos: 3, unread: 0, retried: 1, saved: 2, corrected: 1 },
      failures: expect.arrayContaining([
        { outcome: "saturated", count: 1 },
        { outcome: "timeout", count: 1 },
      ]),
    },
    month: {
      ...{ attempts: 7, failed: 4, photos: 4, unread: 1, retried: 1, saved: 2, corrected: 1 },
      failures: [
        { outcome: "saturated", count: 3 },
        { outcome: "timeout", count: 1 },
      ],
    },
    hours: [
      { hour: 9, attempts: 3, failed: 1 },
      { hour: 10, attempts: 0, failed: 0 },
      { hour: 11, attempts: 4, failed: 3 },
    ],
  });
});

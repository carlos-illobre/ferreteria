// Tests only (RF-US-29, ADR-0047 §8): every session of the test confirmed who acts a moment ago, as after the
// fingerprint or Google again, until `until` (by default 5 minutes after testApp's clock).
import type { TestApp } from "./testApp";

export const confirmedNow = async (
  { db }: Pick<TestApp, "db">,
  until = "2026-12-16T15:05:00.000Z",
): Promise<void> => {
  await db.updateTable("session").set({ confirmed_until: until }).execute();
};

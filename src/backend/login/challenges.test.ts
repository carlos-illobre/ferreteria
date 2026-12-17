// WebAuthn challenges are used once and last 5 minutes (ADR-0031 §3); the expired ones do not pile up in memory.
import { expect, it } from "vitest";
import { challenges } from "./challenges";

it("ADR-0031 §3: a challenge is given back once, within 5 minutes", () => {
  challenges.put("a", "first", new Date("2026-12-16T15:00:00.000Z"));
  challenges.put("b", "second", new Date("2026-12-16T15:06:00.000Z"));
  expect(challenges.take("a", new Date("2026-12-16T15:06:00.000Z"))).toBeUndefined();
  expect(challenges.take("b", new Date("2026-12-16T15:06:00.000Z"))).toBe("second");
  expect(challenges.take("b", new Date("2026-12-16T15:06:00.000Z"))).toBeUndefined();
});

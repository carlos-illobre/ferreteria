// WebAuthn challenges are used once and last passkeyChallengeMinutes (ADR-0031 §3, the host's limits); the expired
// ones do not pile up in memory.
import { expect, it } from "vitest";
import { createChallenges } from "./challenges";
import { defaultSigninLimits } from "./defaultSigninLimits";

const start = Date.parse("2026-12-16T15:00:00.000Z");
const minutesAfter = (minutes: number): Date => new Date(start + minutes * 60_000);
const lasts = 7;

it("ADR-0031 §3, RF-CF-17: a challenge is given back once, within passkeyChallengeMinutes", () => {
  const challenges = createChallenges({ ...defaultSigninLimits, passkeyChallengeMinutes: lasts });
  challenges.put("a", "first", minutesAfter(0));
  challenges.put("c", "third", minutesAfter(0));
  expect(challenges.take("c", minutesAfter(lasts - 0.01))).toBe("third");
  challenges.put("b", "second", minutesAfter(lasts));
  expect(challenges.take("a", minutesAfter(lasts))).toBeUndefined();
  expect(challenges.take("b", minutesAfter(lasts))).toBe("second");
  expect(challenges.take("b", minutesAfter(lasts))).toBeUndefined();
});

// The limit of attempts (ADR-0031 §8, ADR-0043 §5): signInFailures within signInFailureMinutes (securityLimits) block
// an address until its window ends; past 1000 addresses, the ones whose window ended are forgotten, and the ones
// still counting are kept.
import type { Context } from "hono";
import { expect, it } from "vitest";
import type { AppEnv } from "@backend/app/appEnv";
import { securityLimits } from "@shared/security/securityLimits";
import { attempts } from "./attempts";

const from = (ip: string, at: string): Context<AppEnv> =>
  ({
    env: { peer: { via: "socket" } },
    req: { header: () => ip },
    var: { clock: () => new Date(at) },
  }) as unknown as Context<AppEnv>;

const { signInFailures, signInFailureMinutes } = securityLimits;
const minutesAfter = (minutes: number): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + minutes * 60_000).toISOString();

it("ADR-0031 §8, RF-CF-17: signInFailures block the address for signInFailureMinutes, one less does not", () => {
  const ip = "192.0.2.150";
  for (let index = 1; index < signInFailures; index += 1) attempts.fail(from(ip, minutesAfter(0)));
  expect(attempts.isBlocked(from(ip, minutesAfter(0)))).toBe(false);
  attempts.fail(from(ip, minutesAfter(0)));
  expect(attempts.isBlocked(from(ip, minutesAfter(signInFailureMinutes - 0.01)))).toBe(true);
  expect(attempts.isBlocked(from(ip, minutesAfter(signInFailureMinutes)))).toBe(false);
});

it("ADR-0043 §5: old addresses are forgotten, the counting ones are not", () => {
  for (let index = 0; index < signInFailures; index += 1)
    attempts.fail(from("192.0.2.200", "2026-12-16T15:10:00.000Z"));
  for (let index = 0; index < 1000; index += 1)
    attempts.fail(from(`10.1.${index >> 8}.${index & 255}`, "2026-12-16T15:00:00.000Z"));
  attempts.fail(from("192.0.2.201", "2026-12-16T15:16:00.000Z"));
  expect(attempts.isBlocked(from("192.0.2.200", "2026-12-16T15:16:00.000Z"))).toBe(true);
  expect(attempts.isBlocked(from("10.1.0.0", "2026-12-16T15:16:00.000Z"))).toBe(false);
});

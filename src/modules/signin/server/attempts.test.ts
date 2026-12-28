// The limit of attempts (ADR-0031 §8, ADR-0043 §5): signInFailures within signInFailureMinutes (the host's limits)
// block an address until its window ends; past 1000 addresses, the ones whose window ended are forgotten, and the
// ones still counting are kept.
import type { Context } from "hono";
import { describe, expect, it } from "vitest";
import { createAttempts } from "./attempts";
import { defaultSigninLimits } from "./defaultSigninLimits";
import type { SigninEnv, SigninSetup } from "./signinSetup";

// A request from that IP at that instant of the clock, and once that really passed (the same, unless the clock jumped),
// as the host's clientIpOf, clockOf and elapsedMsOf read them.
const from = (ip: string, at: string, elapsed = at): Context<SigninEnv> =>
  ({ req: { header: () => ip }, var: { at, elapsed } }) as unknown as Context<SigninEnv>;

const limits = { ...defaultSigninLimits, signInFailures: 4, signInFailureMinutes: 20 };
const newAttempts = (): ReturnType<typeof createAttempts<SigninEnv>> =>
  createAttempts({
    limits,
    clientIpOf: (c) => String(c.req.header("X-Forwarded-For")),
    clockOf: (c) => new Date((c.var as unknown as { at: string }).at),
    elapsedMsOf: (c) => Date.parse((c.var as unknown as { elapsed: string }).elapsed),
  } as SigninSetup<SigninEnv>);

const { signInFailures, signInFailureMinutes } = limits;
const minutesAfter = (minutes: number): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + minutes * 60_000).toISOString();

it("ADR-0031 §8, RF-CF-17: signInFailures block the address for signInFailureMinutes, one less does not", () => {
  const attempts = newAttempts();
  const ip = "192.0.2.150";
  for (let index = 1; index < signInFailures; index += 1) attempts.fail(from(ip, minutesAfter(0)));
  expect(attempts.isBlocked(from(ip, minutesAfter(0)))).toBe(false);
  attempts.fail(from(ip, minutesAfter(0)));
  expect(attempts.isBlocked(from(ip, minutesAfter(signInFailureMinutes - 0.01)))).toBe(true);
  expect(attempts.isBlocked(from(ip, minutesAfter(signInFailureMinutes)))).toBe(false);
});

it("ADR-0043 §5: old addresses are forgotten, the counting ones are not", () => {
  const attempts = newAttempts();
  for (let index = 0; index < signInFailures; index += 1)
    attempts.fail(from("192.0.2.200", minutesAfter(10)));
  for (let index = 0; index < 1000; index += 1)
    attempts.fail(from(`10.1.${index >> 8}.${index & 255}`, minutesAfter(0)));
  attempts.fail(from("192.0.2.201", minutesAfter(signInFailureMinutes + 1)));
  expect(attempts.isBlocked(from("192.0.2.200", minutesAfter(signInFailureMinutes + 1)))).toBe(true);
  expect(attempts.isBlocked(from("10.1.0.0", minutesAfter(signInFailureMinutes + 1)))).toBe(false);
});

describe("a server clock that jumps ahead and comes back (S11)", () => {
  const ip = "192.0.2.160";
  const ahead = 24 * 60;
  const failAll = (attempts: ReturnType<typeof newAttempts>, at: string): void => {
    for (let index = 0; index < signInFailures; index += 1) attempts.fail(from(ip, at, minutesAfter(0)));
  };
  // The clock says one thing; those minutes really passed.
  const isBlocked = (attempts: ReturnType<typeof newAttempts>, clock: number, passed: number): boolean =>
    attempts.isBlocked(from(ip, minutesAfter(clock), minutesAfter(passed)));

  it("an address blocked while it was ahead waits signInFailureMinutes, not until the clock catches up", () => {
    const attempts = newAttempts();
    failAll(attempts, minutesAfter(ahead));
    expect(isBlocked(attempts, 1, 1)).toBe(true);
    expect(isBlocked(attempts, signInFailureMinutes - 1, signInFailureMinutes - 1)).toBe(true);
    expect(isBlocked(attempts, signInFailureMinutes, signInFailureMinutes)).toBe(false);
  });

  it("an address blocked before never gets out early: neither while it is ahead nor once it is back", () => {
    const attempts = newAttempts();
    failAll(attempts, minutesAfter(0));
    expect(isBlocked(attempts, ahead, 1)).toBe(true);
    // Enough other addresses to forget the old ones while it is ahead.
    for (let index = 0; index < 1000; index += 1)
      attempts.fail(from(`10.2.${index >> 8}.${index & 255}`, minutesAfter(ahead), minutesAfter(1)));
    expect(isBlocked(attempts, 2, 2)).toBe(true);
    expect(isBlocked(attempts, signInFailureMinutes, signInFailureMinutes)).toBe(false);
  });
});

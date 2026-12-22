// ADR-0031 §8: an operation behind the limit of failed attempts answers 429 while its IP is blocked; each of its
// refusals counts one more failure, but not a 429 of its own nor a failure of the server.
import { describe, expect, it } from "vitest";
import { createAttempts } from "./attempts";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { limitedAttempt } from "./limitedAttempt";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import type { Context } from "hono";

const c = {} as Context<SigninEnv>;
const newAttempts = (): ReturnType<typeof createAttempts<SigninEnv>> =>
  createAttempts({
    limits: { ...defaultSigninLimits, signInFailures: 2 },
    clientIpOf: () => "192.0.2.70",
    clockOf: () => new Date("2026-12-16T15:00:00.000Z"),
  } as unknown as SigninSetup<SigninEnv>);
const refusing = (error: Error) => (): never => {
  throw error;
};

describe("an operation behind the limit of attempts", () => {
  it("ADR-0031 §8: answers what the operation gives while the IP is not blocked", async () => {
    expect(await limitedAttempt(newAttempts(), c, () => "done")).toBe("done");
  });

  it("ADR-0031 §8: each refusal counts; once blocked, 429 too_many_attempts without running it", async () => {
    const attempts = newAttempts();
    const expired = new SigninError(410, "code_expired", "The code no longer serves.");
    for (let index = 0; index < 2; index += 1)
      await expect(limitedAttempt(attempts, c, refusing(expired))).rejects.toBe(expired);
    await expect(limitedAttempt(attempts, c, () => "done")).rejects.toMatchObject({
      status: 429,
      code: "too_many_attempts",
    });
  });

  it("ADR-0031 §8: a 429 of its own and a failure of the server do not count", async () => {
    const attempts = newAttempts();
    const tooMany = new SigninError(429, "too_many_codes", "Too many codes.");
    for (let index = 0; index < 2; index += 1) {
      await expect(limitedAttempt(attempts, c, refusing(tooMany))).rejects.toBe(tooMany);
      await expect(limitedAttempt(attempts, c, refusing(new Error("disk full")))).rejects.toThrow();
    }
    expect(attempts.isBlocked(c)).toBe(false);
  });
});

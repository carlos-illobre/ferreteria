// RF-US-02 (ADR-0031 §4): the computer trades its approved code and its secret for a computer session of whoever
// approved it; the code is spent, it does not serve twice.
import type { Context } from "hono";
import { limitedAttempt } from "./limitedAttempt";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";
import { startSession } from "./startSession";

export const enterComputer = <E extends SigninEnv>(
  { setup, attempts, codes }: SigninState<E>,
  c: Context<E>,
  secret: string,
): Promise<{ isIn: true }> =>
  limitedAttempt(attempts, c, async () => {
    const userId = codes.take(secret, setup.clockOf(c));
    await startSession(setup, c, { userId, device: "computer" });
    return { isIn: true as const };
  });

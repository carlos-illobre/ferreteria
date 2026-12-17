// RF-US-02 (ADR-0031 §4): the computer trades its approved code and its secret for a computer session of whoever
// approved it; the code is spent, it does not serve twice.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { computerCodes } from "./computerCodes";
import { limitedAttempt } from "./limitedAttempt";
import { startSession } from "./startSession";

export const enterComputer = (c: Context<AppEnv>, secret: string): Promise<{ isIn: true }> =>
  limitedAttempt(c, async () => {
    await startSession(c, computerCodes.take(secret, c.var.clock()), "computer");
    return { isIn: true as const };
  });

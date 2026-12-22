// RF-US-02 (ADR-0031 §4): the computer trades its approved code and its secret for a computer session of whoever
// approved it; the code is spent, it does not serve twice.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { signin } from "@backend/app/signin";
import { limitedAttempt } from "@modules/signin/server/limitedAttempt";
import { computerCodes } from "./computerCodes";

export const enterComputer = (c: Context<AppEnv>, secret: string): Promise<{ isIn: true }> =>
  limitedAttempt(signin.pieces.attempts, c, async () => {
    await signin.startSession(c, { userId: computerCodes.take(secret, c.var.clock()), device: "computer" });
    return { isIn: true as const };
  });

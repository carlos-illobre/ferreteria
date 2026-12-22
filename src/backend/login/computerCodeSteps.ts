// RF-US-02 (ADR-0031 §4): the steps of the computer's code. The computer, without session, asks for a code and waits
// for what happens to it; the signed-in phone reads it (still locked: the fingerprint comes next). Approving it with
// the fingerprint: approveComputerCode.ts. Reading it tells the phone which computer asked (ADR-0031 §4 step 2).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { signin, signinSetup } from "@backend/app/signin";
import { limitedAttempt } from "@modules/signin/server/limitedAttempt";
import { phoneSession } from "@modules/signin/server/phoneSession";
import type { CodeComputer, CodeStep, CodeWait, ComputerCode } from "@modules/signin/shared/types";
import { clientNetwork } from "./clientNetwork";
import { securityLimits } from "@shared/security/securityLimits";
import { computerCodes } from "./computerCodes";

export const newComputerCode = (c: Context<AppEnv>): Promise<ComputerCode> =>
  limitedAttempt(signin.pieces.attempts, c, () => {
    const asker = { network: clientNetwork(c), userAgent: c.req.header("User-Agent") ?? "" };
    return { ...computerCodes.issue(c.var.clock(), asker), seconds: securityLimits.computerCodeSeconds };
  });

export const waitComputerCode = async (
  c: Context<AppEnv>,
  { secret, after }: { secret: string; after: CodeWait },
): Promise<{ step: CodeStep }> => ({ step: await computerCodes.wait(secret, after, c.var.clock()) });

export const readComputerCode = (c: Context<AppEnv>, code: string): Promise<{ computer: CodeComputer }> =>
  limitedAttempt(signin.pieces.attempts, c, async () => {
    const session = await phoneSession(signinSetup, c);
    const reader = { code, sessionHash: session.tokenHash, now: c.var.clock() };
    return { computer: computerCodes.read(reader, clientNetwork(c)) };
  });

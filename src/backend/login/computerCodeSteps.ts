// RF-US-02 (ADR-0031 §4): the steps of the computer's code. The computer, without session, asks for a code and waits
// for what happens to it; the signed-in phone reads it (still locked: the fingerprint comes next). Approving it with
// the fingerprint: approveComputerCode.ts.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import type { CodeStep, CodeWait, ComputerCode } from "@shared/login/types";
import { codeSeconds, computerCodes } from "./computerCodes";
import { limitedAttempt } from "./limitedAttempt";
import { phoneSession } from "./phoneSession";

export const newComputerCode = (c: Context<AppEnv>): Promise<ComputerCode> =>
  limitedAttempt(c, () => ({ ...computerCodes.issue(c.var.clock()), seconds: codeSeconds }));

export const waitComputerCode = async (
  c: Context<AppEnv>,
  { secret, after }: { secret: string; after: CodeWait },
): Promise<{ step: CodeStep }> => ({ step: await computerCodes.wait(secret, after, c.var.clock()) });

export const readComputerCode = (c: Context<AppEnv>, code: string): Promise<{ isRead: true }> =>
  limitedAttempt(c, async () => {
    const session = await phoneSession(c);
    computerCodes.read(code, session.tokenHash, c.var.clock());
    return { isRead: true as const };
  });

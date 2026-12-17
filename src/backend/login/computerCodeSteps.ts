// RF-US-02 (ADR-0031 §4): the steps of the computer's code. The computer, without session, asks for a code and waits
// for what happens to it; the signed-in phone reads it (still locked: the fingerprint comes next) and, unlocked for
// the day by that fingerprint, approves it. Only the phone session that read it approves it.
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "@backend/app/appEnv";
import { hashToken } from "@backend/app/hashToken";
import { sessionCookie } from "@backend/app/sessionCookie";
import type { CodeStep, CodeWait, ComputerCode } from "@shared/login/types";
import { codeSeconds, computerCodes } from "./computerCodes";
import { limitedAttempt } from "./limitedAttempt";
import { phoneOnly } from "./phoneOnly";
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

// The session check let in only a session unlocked for today.
export const approveComputerCode = (c: Context<AppEnv>, code: string): Promise<{ isApproved: true }> =>
  limitedAttempt(c, () => {
    phoneOnly(c);
    const sessionHash = hashToken(String(getCookie(c, sessionCookie)));
    computerCodes.approve(code, { sessionHash, userId: c.var.session.userId }, c.var.clock());
    return { isApproved: true as const };
  });

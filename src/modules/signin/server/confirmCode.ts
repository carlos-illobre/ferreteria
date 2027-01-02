// RF-US-29 (ADR-0047 §8): a computer has no fingerprint of its own, so who acts on it confirms with the one on their
// phone. The computer asks with its session for a one-time code, shows it and waits for its steps (waitComputerCode); a
// phone reads it (readComputerCode, which tells it what the code is for) and puts a fresh fingerprint of the same account
// for that very code (computerCodeOptions, then here; no session needed on the phone), or refuses it. It confirms the session that asked
// and no other: the code's secret opens nothing, it only tells the computer how its code goes. A code to come in never
// gets here, nor this one to enterComputer.
import type { Context } from "hono";
import type { ConfirmCode } from "../shared/types";
import { checkedApproval, phoneSessionIfAny, type CodeApprovalBody } from "./approveComputerCode";
import { clientNetwork } from "./clientNetwork";
import { codeGone, type CodeSession } from "./codeEntry";
import { confirmedStep } from "./confirmedStep";
import { confirmSession } from "./confirmSession";
import { lastPasskeyAt } from "./lastPasskeyAt";
import { limitedAttempt } from "./limitedAttempt";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";
import { tokenHashOf } from "./tokenHashOf";

export const newConfirmCode = <E extends SigninEnv>(
  { setup, attempts, codes }: SigninState<E>,
  c: Context<E>,
  step: string | null,
): Promise<ConfirmCode> =>
  limitedAttempt(attempts, c, async () => {
    const { userId } = c.var.session;
    const asker = {
      network: clientNetwork(setup.clientIpOf(c)),
      userAgent: c.req.header("User-Agent") ?? "",
      purpose: "confirm" as const,
      confirms: { tokenHash: tokenHashOf(c), userId, step },
    };
    const hasFingerprint = (await lastPasskeyAt(setup.dbOf(c), userId)) !== null;
    const code = codes.issue(setup.clockOf(c), asker);
    return { ...code, seconds: setup.limits.computerCodeSeconds, hasFingerprint };
  });

export const approveConfirmCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  body: CodeApprovalBody,
): Promise<{ isApproved: true }> =>
  limitedAttempt(state.attempts, c, async () => {
    const { setup, codes } = state;
    const { at, userId, confirms } = await checkedApproval({ state, c }, body, "confirm");
    // The purpose was checked: a code to confirm always names its session.
    const { tokenHash, userId: isIn, step } = confirms as CodeSession;
    if (isIn !== userId) throw codes.ofOtherAccount(at);
    const confirmed = { tokenHash, now: at.now, method: "phone" } as const;
    if (!(await confirmSession(setup.dbOf(c), setup.limits, confirmed))) throw codeGone();
    confirmedStep.given(state.challenges, confirmed, step);
    codes.approve(at, userId);
    return { isApproved: true as const };
  });

export const refuseConfirmCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<{ isRefused: true }> =>
  limitedAttempt(state.attempts, c, async () => {
    // Whose phone it was, for an audit, if it has a session.
    await phoneSessionIfAny(state, c);
    state.codes.refuse({ code, now: state.setup.clockOf(c) });
    return { isRefused: true as const };
  });

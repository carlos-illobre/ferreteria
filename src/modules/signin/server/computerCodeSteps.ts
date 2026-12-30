// RF-US-02 (ADR-0031 §4): the steps of the computer's code. The computer, without session, asks for a code and waits
// for what happens to it; any phone reads it, without a session or with one (the fingerprint, next, says who it is). Approving it with
// the fingerprint: approveComputerCode.ts. Reading it tells the phone which computer asked (ADR-0031 §4 step 2) and
// what for, and whether the phone has a session, to know what it lacks if it has no fingerprint: a code to confirm who acts (confirmCode.ts) is read and waited for here too.
import type { Context } from "hono";
import type { CodePurpose, CodeRead, CodeStep, CodeWait, ComputerCode } from "../shared/types";
import { phoneSessionIfAny } from "./approveComputerCode";
import { clientNetwork } from "./clientNetwork";
import { limitedAttempt } from "./limitedAttempt";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";

const newCode = <E extends SigninEnv>(
  { setup, attempts, codes }: SigninState<E>,
  c: Context<E>,
  purpose: Exclude<CodePurpose, "confirm">,
): Promise<ComputerCode> =>
  limitedAttempt(attempts, c, () => {
    const asker = {
      network: clientNetwork(setup.clientIpOf(c)),
      userAgent: c.req.header("User-Agent") ?? "",
      purpose,
      confirms: null,
    };
    return { ...codes.issue(setup.clockOf(c), asker), seconds: setup.limits.computerCodeSeconds };
  });

export const newComputerCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
): Promise<ComputerCode> => newCode(state, c, "enter");

// RF-US-06: asked by a computer already in, to connect a phone: approved, it never lets a computer in.
export const newConnectCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
): Promise<ComputerCode> => newCode(state, c, "connect");

export const waitComputerCode = async <E extends SigninEnv>(
  { setup, codes }: SigninState<E>,
  c: Context<E>,
  { secret, after }: { secret: string; after: CodeWait },
): Promise<{ step: CodeStep }> => ({ step: await codes.wait(secret, after, setup.clockOf(c)) });

export const readComputerCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<CodeRead> =>
  limitedAttempt(state.attempts, c, async () => {
    const network = clientNetwork(state.setup.clientIpOf(c));
    const computer = state.codes.read({ code, now: state.setup.clockOf(c) }, network);
    return { computer, isSignedIn: (await phoneSessionIfAny(state, c)) !== undefined };
  });

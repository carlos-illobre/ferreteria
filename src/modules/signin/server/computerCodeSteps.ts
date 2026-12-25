// RF-US-02 (ADR-0031 §4): the steps of the computer's code. The computer, without session, asks for a code and waits
// for what happens to it; the signed-in phone reads it (still locked: the fingerprint comes next). Approving it with
// the fingerprint: approveComputerCode.ts. Reading it tells the phone which computer asked (ADR-0031 §4 step 2) and
// what for: a code to confirm who acts (confirmCode.ts) is read and waited for here too.
import type { Context } from "hono";
import type { CodeComputer, CodeStep, CodeWait, ComputerCode } from "../shared/types";
import { codeReader } from "./approveComputerCode";
import { clientNetwork } from "./clientNetwork";
import { limitedAttempt } from "./limitedAttempt";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";

export const newComputerCode = <E extends SigninEnv>(
  { setup, attempts, codes }: SigninState<E>,
  c: Context<E>,
): Promise<ComputerCode> =>
  limitedAttempt(attempts, c, () => {
    const asker = {
      network: clientNetwork(setup.clientIpOf(c)),
      userAgent: c.req.header("User-Agent") ?? "",
      confirms: null,
    };
    return { ...codes.issue(setup.clockOf(c), asker), seconds: setup.limits.computerCodeSeconds };
  });

export const waitComputerCode = async <E extends SigninEnv>(
  { setup, codes }: SigninState<E>,
  c: Context<E>,
  { secret, after }: { secret: string; after: CodeWait },
): Promise<{ step: CodeStep }> => ({ step: await codes.wait(secret, after, setup.clockOf(c)) });

export const readComputerCode = <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  code: string,
): Promise<{ computer: CodeComputer }> =>
  limitedAttempt(state.attempts, c, async () => {
    const [, reader] = await codeReader(state, c, code);
    return { computer: state.codes.read(reader, clientNetwork(state.setup.clientIpOf(c))) };
  });

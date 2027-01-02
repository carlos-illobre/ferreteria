// RF-CF-33, RF-US-29, ADR-0048 §20: recovering a copy asks for a confirmation of its own, good for that and nothing else: the one of a
// moment ago (for preparing it, or for any other change) does not serve, nor one given after being asked but for something else. So it is
// asked always, each time with a step of its own (ADR-0047 §8), and only the fingerprint given for that step lets this very copy through, once.
import { randomUUID } from "node:crypto";
import type { Context } from "hono";
import { confirmNeeded } from "@modules/access/server/confirmGate";
import type { AppEnv } from "@backend/app/appEnv";
import { signin } from "@backend/app/signin";
import { recovery } from "./recovery";

// The last one asked: whom, for which copy, and its step.
let asked = { of: "", step: "" };

const forgetConfirmation = async (c: Context<AppEnv>, session: string): Promise<void> => {
  await c.var.db
    .updateTable("session")
    .set({ confirmed_until: null, confirmed_with: null })
    .where("token_hash", "=", session)
    .execute();
};

export const ownConfirmation = async (c: Context<AppEnv>): Promise<void> => {
  const session = signin.tokenHashOf(c);
  const of = `${session} ${String(recovery.state().plan?.id)}`;
  const isGiven = signin.takeConfirmedStep(c) === asked.step;
  const isAnswered = isGiven && asked.of === of && c.var.session.isConfirmed;
  await forgetConfirmation(c, session);
  asked = { of, step: randomUUID() };
  if (!isAnswered) throw confirmNeeded("backups.restore", asked.step);
};

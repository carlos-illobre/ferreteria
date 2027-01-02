// RF-CF-33, RF-US-29, ADR-0048 §20: recovering a copy asks for a confirmation of its own, good for that and nothing else: the one of a
// moment ago (for preparing it, or for any other change) does not serve. So it is asked always, and only the one given
// after being asked for this very copy lets it through, once.
import type { Context } from "hono";
import { confirmNeeded } from "@modules/access/server/confirmGate";
import type { AppEnv } from "@backend/app/appEnv";
import { signin } from "@backend/app/signin";
import { recovery } from "./recovery";

// Whom it was asked of, and for which copy.
let asked = "";

const forgetConfirmation = async (c: Context<AppEnv>, session: string): Promise<void> => {
  await c.var.db
    .updateTable("session")
    .set({ confirmed_until: null, confirmed_with: null })
    .where("token_hash", "=", session)
    .execute();
};

export const ownConfirmation = async (c: Context<AppEnv>): Promise<void> => {
  const session = signin.tokenHashOf(c);
  const asking = `${session} ${String(recovery.state().plan?.id)}`;
  const isAnswered = asked === asking && c.var.session.isConfirmed;
  await forgetConfirmation(c, session);
  asked = isAnswered ? "" : asking;
  if (!isAnswered) throw confirmNeeded("backups.restore");
};

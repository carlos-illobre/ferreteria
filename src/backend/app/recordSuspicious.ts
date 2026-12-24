// RF-AU-11 (ADR-0052 §6): a refusal of what the screens never offer nor send (suspiciousCodes) goes to Anomalías, one
// per account and day with the routes it asked for («Pedido que la pantalla no ofrece»); any other refusal opens
// nothing. Without a session there is no account to name: nothing either. It never throws, and it runs outside the
// audited action in course: it is not something the person changed.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Context } from "hono";
import { recordRefusal } from "@modules/anomalies/server/recordRefusal";
import { createReportLimiter } from "@modules/anomalies/server/reportLimiter";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import { anomalySetup } from "./anomalies";
import type { AppEnv } from "./appEnv";

const outsideAction = AsyncLocalStorage.snapshot();
const limiter = createReportLimiter();

export const recordSuspicious = async (
  c: Context<AppEnv>,
  refused: { where: string; code: string },
): Promise<void> => {
  const session = c.var.session as SignedInSession | undefined;
  if (!session) return;
  const { userId } = session;
  const now = c.var.clock();
  await outsideAction(() => recordRefusal(c.var.db, anomalySetup, { ...refused, userId, limiter, now }));
};

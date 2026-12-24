// RF-AU-11 (ADR-0052 §6): a refusal of what the screens never offer nor send (suspiciousCodes) goes to Anomalías, one
// per account and day with the routes it asked for («Pedido que la pantalla no ofrece»); any other refusal opens
// nothing. Without a session there is no account to name: nothing either. Nor for
// a permission the person holds that waits for a confirmation (RF-US-29): the route refuses it inside as no_permission
// and then asks to confirm, which the screens do all the time. It never throws, and it runs outside the
// audited action in course: it is not something the person changed.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Context } from "hono";
import { AccessError } from "@modules/access/server/accessError";
import { recordRefusal } from "@modules/anomalies/server/recordRefusal";
import { createReportLimiter } from "@modules/anomalies/server/reportLimiter";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import { anomalySetup } from "./anomalies";
import type { AppEnv } from "./appEnv";

const outsideAction = AsyncLocalStorage.snapshot();
const limiter = createReportLimiter();

interface Refused {
  where: string;
  code: string;
  error: Error;
}

const waitsToConfirm = (c: Context<AppEnv>, { code, error }: Refused): boolean =>
  error instanceof AccessError &&
  code === "no_permission" &&
  c.var.heldPermissions.has(String(error.refusal.permission));

export const recordSuspicious = async (c: Context<AppEnv>, refused: Refused): Promise<void> => {
  const session = c.var.session as SignedInSession | undefined;
  if (!session || waitsToConfirm(c, refused)) return;
  const { userId } = session;
  const { where, code } = refused;
  const now = c.var.clock();
  await outsideAction(() => recordRefusal(c.var.db, anomalySetup, { where, code, userId, limiter, now }));
};

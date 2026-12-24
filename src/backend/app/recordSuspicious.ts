// RF-AU-11 (ADR-0052 §6): a refusal of what the screens never offer nor send (suspiciousCodes) goes to Anomalías, one
// per account and day with the routes it asked for («Pedido que la pantalla no ofrece»); any other refusal opens
// nothing. Without a session there is no account to name: nothing either. Nor for a
// permission the person holds that waits for a confirmation (RF-US-29): the route refuses it inside as no_permission
// and then asks to confirm, which the screens do all the time. A page or an image another site opened, with the person's cookie (SameSite=Lax), is not theirs either (S5 SRV-3): only
// reading can arrive so (originCheck refuses the actions), and as anyone may write those headers by hand, it leaves a
// line in the service's log, once an hour for each account and route. Nor is what somebody asked
// for with a permission they lost a moment ago (lostPermissions, S5 UI-1): the same line. It never throws, and it runs outside the audited
// action in course: it is not something the person changed.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Context } from "hono";
import { matchedRoutes } from "hono/route";
import { AccessError } from "@modules/access/server/accessError";
import { recordRefusal } from "@modules/anomalies/server/recordRefusal";
import { isRead } from "@modules/request-guard/server/isRead";
import { createReportLimiter } from "@modules/anomalies/server/reportLimiter";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import { guardIds } from "./access";
import { anomalySetup } from "./anomalies";
import type { AppEnv } from "./appEnv";
import { lostPermissions } from "./lostPermissions";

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

// The screens only ask with fetch, from this same site. A browser that says nothing is taken as the screens.
const isFromElsewhere = (c: Context<AppEnv>): boolean =>
  isRead(c.req.method) &&
  (c.req.header("Sec-Fetch-Mode") === "navigate" ||
    (c.req.header("Sec-Fetch-Site") ?? "same-origin") !== "same-origin");

// Any of the permissions the route takes, or the one its handler asked for.
const isJustLost = (c: Context<AppEnv>, { code, error }: Refused, now: Date): boolean => {
  if (code !== "no_permission" || !(error instanceof AccessError)) return false;
  const ofRoute = matchedRoutes(c).flatMap(({ handler }) => guardIds(handler) ?? []);
  return lostPermissions.has(c.var.session.userId, [String(error.refusal.permission), ...ofRoute], now);
};

// Why it is not the person's doing, for the log; undefined when it is.
const excuseOf = (c: Context<AppEnv>, refused: Refused, now: Date): string | undefined => {
  if (isFromElsewhere(c)) return "opened from another site or by its address";
  return isJustLost(c, refused, now) ? "with a permission just lost" : undefined;
};

export const recordSuspicious = async (c: Context<AppEnv>, refused: Refused): Promise<void> => {
  const session = c.var.session as SignedInSession | undefined;
  if (!session || waitsToConfirm(c, refused)) return;
  const { userId } = session;
  const { where, code } = refused;
  const now = c.var.clock();
  const excuse = excuseOf(c, refused, now);
  if (excuse) {
    if (limiter.take(`excused|${userId}|${where}`, now) === 1)
      console.warn(`Refused, ${excuse}: ${where} (${code}), account ${userId}`);
    return;
  }
  await outsideAction(() => recordRefusal(c.var.db, anomalySetup, { where, code, userId, limiter, now }));
};

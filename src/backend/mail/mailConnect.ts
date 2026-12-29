// «Conectar el Gmail del negocio» on the request (CU-28, ADR-0062 §2, RF-US-29): the start, which asks to confirm who acts, answers Google's address and keeps its state with this session; the
// return comes from Google with the same session (its cookie is SameSite=Lax) to /api/mail/callback and ends on /secrets?mail=<result>.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { googleReturnStates } from "@backend/app/googleReturnStates";
import { mailAccount } from "@backend/app/mailAccount";
import { signin } from "@backend/app/signin";
import { ApiError } from "@modules/request-guard/server/apiError";
import { siteOrigin } from "@modules/signin/server/siteOrigin";
import type { MailConnectResult } from "@shared/mail/types";
import { securityLimits } from "@shared/security/securityLimits";
import { finishMailConnect } from "./finishMailConnect";
import { mailGoogle } from "./mailGoogle";

const states = googleReturnStates(securityLimits.mailConnectStateMinutes);

// The address the owner adds to the client in Google.
export const mailCallbackOf = (c: Context<AppEnv>): string => `${siteOrigin(c).origin}/api/mail/callback`;

// Preproduction, or an installation that does not know which it is, holds no key to a mailbox (RF-CR-12).
export const requireOpenMail = (): void => {
  if (mailAccount.isClosed())
    throw new ApiError(409, "mail_closed", "This installation connects no mailbox.");
};

const start = async (c: Context<AppEnv>): Promise<{ url: string }> => {
  requireOpenMail();
  const client = await mailAccount.client(c.var);
  if (!client) throw new ApiError(409, "mail_no_client", "The keys of the Google project are not loaded.");
  const { url, checks } = await mailGoogle.consentUrl(client, mailCallbackOf(c));
  states.keep(checks, { tokenHash: signin.tokenHashOf(c), now: c.var.clock() });
  return { url };
};

const connect = async (c: Context<AppEnv>): Promise<MailConnectResult | "notStarted"> => {
  const asker = { tokenHash: signin.tokenHashOf(c), now: c.var.clock() };
  const checks = states.take(c.req.query("state") ?? "", asker);
  if (!checks) return "notStarted";
  const client = await mailAccount.client(c.var);
  if (!client) return "notConnected";
  const currentUrl = new URL(`${mailCallbackOf(c)}?${new URL(c.req.url).searchParams}`);
  return finishMailConnect(c, { client, currentUrl, checks });
};

const refusals = {
  sharedAccount: "mail_shared_account",
  noSending: "mail_no_sending",
  notConnected: "mail_not_connected",
  // Only a link somebody opened: nothing is written (app/audit.ts).
  notStarted: "mail_not_started",
} as const;

const finish = async (c: Context<AppEnv>): Promise<MailConnectResult> => {
  const result = await connect(c);
  if (result !== "connected") auditSummary({ rejected: refusals[result] });
  return result === "notStarted" ? "notConnected" : result;
};

export const mailConnect = { start, finish };

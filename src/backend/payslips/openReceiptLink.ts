// RF-RS-68 to RF-RS-70 ADR-0063: the page the mail opens. It asks for a challenge, the same for anybody, and sends the link's token with the phone's answer: only a phone linked by the
// receipt's own employee gets its PDF, in that answer and at no address. Everything else (no such link, somebody else's, expired, voided, a phone nobody linked) gets one same refusal.
import type { Context } from "hono";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { openLink, type OpenedLink } from "@modules/payslip/server/openLink";
import { ApiError } from "@modules/request-guard/server/apiError";
import { answeredIn } from "@modules/signin/server/answeredIn";
import { hashToken } from "@modules/signin/server/hashToken";
import { receiptUntilHeader } from "@shared/payslips/receiptUntilHeader";
import { securityLimits } from "@shared/security/securityLimits";
import { createOpenChallenges } from "./openChallenges";
import { payslipDb } from "./payslipWrite";
import { phoneKeys } from "./phoneKeys";

const challenges = createOpenChallenges(securityLimits.phoneAnswerMinutes * 60_000);

const newChallenge = (c: Context<AppEnv>): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  phoneKeys.toOpen(c, challenges.make(c.var.clock()));

interface Asked {
  token: string;
  assertion: AuthenticationResponseJSON;
}

const find = async (c: Context<AppEnv>, { token, assertion }: Asked): Promise<OpenedLink | null> => {
  const now = c.var.clock();
  const challenge = answeredIn(assertion);
  if (!challenges.isOurs(challenge, now)) return null;
  const employeeId = await phoneKeys.ownerOf(c, assertion, challenge);
  if (employeeId === null || !challenges.spend(challenge, now)) return null;
  return openLink(payslipDb(c), { tokenHash: hashToken(token), employeeId, now: now.toISOString() });
};

const open = async (c: Context<AppEnv>, asked: Asked): Promise<Response> => {
  const opened = await find(c, asked);
  if (!opened) throw new ApiError(403, "receipt_closed", "It does not open with this phone.");
  return c.body(new Uint8Array(opened.pdf), 200, {
    "Content-Type": "application/pdf",
    // A name that says nothing of whose it is.
    "Content-Disposition": 'attachment; filename="recibo.pdf"',
    [receiptUntilHeader]: businessDay(new Date(opened.expiresAt)),
  });
};

export const openReceiptLink = { newChallenge, open };

// Google's side of «Conectar el Gmail del negocio» (ADR-0062 §2, RF-CR-01, RF-CR-03; developers.google.com/identity/protocols/oauth2/web-server): the sign-in module's
// code flow (PKCE, state and nonce) with the client of the Gmail's own project, asking for openid, email and gmail.send, the least that sends, and never for the scopes
// given before (include_granted_scopes). select_account: whoever connects has other accounts open. Tokens never reach a log, an error nor an answer.
import { mailAccount } from "@backend/app/mailAccount";
import { google, type GoogleChecks, type GoogleClient } from "@modules/signin/server/google";
import { secretSettings } from "@shared/secrets/secretSettings";
import type { MailClientRefusal } from "@shared/mail/types";

const tokenUrl = "https://oauth2.googleapis.com/token";
const revokeUrl = "https://oauth2.googleapis.com/revoke";
export const gmailSendScope = "https://www.googleapis.com/auth/gmail.send";

const post = (url: string, body: Record<string, string>): Promise<Response | null> => {
  const signal = AbortSignal.timeout(secretSettings.secretTestSeconds.initial * 1000);
  const init = { method: "POST", body: new URLSearchParams(body), signal, redirect: "error" } as const;
  return fetch(url, init).catch(() => null);
};

const consentUrl = async (
  client: GoogleClient,
  redirectUri: string,
): Promise<{ url: string; checks: GoogleChecks }> => {
  const params = {
    scope: `openid email ${gmailSendScope}`,
    access_type: "offline",
    prompt: "consent select_account",
  };
  const { url, checks } = await google.start(client, redirectUri, params);
  return { url: url.href, checks };
};

export interface MailGrant {
  // Undefined if Google did not verify it.
  email: string | undefined;
  accessToken: string;
  refreshToken: string | undefined;
  // Google lets the person untick it.
  canSend: boolean;
}

// Throws when the return does not match the checks, or the person cancelled at Google.
const exchange = async (
  client: GoogleClient,
  back: { currentUrl: URL; checks: GoogleChecks },
): Promise<MailGrant> => {
  const tokens = await google.grant(client, { ...back, fetch });
  return {
    email: google.verifiedEmailOf(tokens.claims()),
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    canSend: (tokens.scope ?? "").split(" ").includes(gmailSendScope),
  };
};

// Ends the whole grant, for every installation that shares the project (ADR-0062 §2): only production does it, so another connected with its project by mistake never cuts its mail; the others just forget theirs.
// As far as it can: whoever asks forgets the token either way.
const revoke = async (token: string): Promise<void> => {
  if (mailAccount.givesBack()) await post(revokeUrl, { token });
};

const badClient = new Set<unknown>(["invalid_client", "unauthorized_client", "deleted_client"]);

// What Google complains of; null: it did not answer as it does.
const complaintOf = async (response: Response | null): Promise<string | null> => {
  if (!response || response.status >= 500 || response.status === 429) return null;
  const { error } = Object(await response.json().catch(() => null)) as { error?: unknown };
  return typeof error === "string" ? error : null;
};

// ADR-0049 §3.5: the project's keys are tried with a code nobody gave. Google looks at the keys first: with good ones it complains of something else.
const testClient = async (client: GoogleClient, redirectUri: string): Promise<MailClientRefusal | null> => {
  const complaint = await complaintOf(
    await post(tokenUrl, {
      ...{ grant_type: "authorization_code", code: "prueba", redirect_uri: redirectUri },
      ...{ client_id: client.id, client_secret: client.secret },
    }),
  );
  if (complaint === null) return "unreachable";
  return badClient.has(complaint) ? "rejected" : null;
};

export const mailGoogle = { consentUrl, exchange, revoke, testClient };

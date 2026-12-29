// The two requests of a send to Google (ADR-0062 §3; developers.google.com/workspace/gmail/api: users.messages.send, «Upload attachments» and
// «Resolve errors»; developers.google.com/identity/protocols/oauth2/web-server): the access token of the kept permission and the message, whole.
// Nothing is tried again (RF-CR-09). An error leaves here only as a fixed code: never a body, a token nor an address. Neither follows a redirect, which would
// take the token elsewhere.
import type { MailFailure } from "../shared/types";
import type { MailAccount } from "./mailHost";

const tokenUrl = "https://oauth2.googleapis.com/token";
const sendUrl = "https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media";

export interface GmailDeps {
  fetch: typeof fetch;
  signal: AbortSignal;
}

export type Handed = { state: "sent" } | { state: "failed"; failure: MailFailure } | { state: "unknown" };

const failed = (failure: MailFailure): Handed => ({ state: "failed", failure });

interface GoogleAnswer {
  access_token?: unknown;
  // OAuth's is a word; Gmail's, an object with its reasons.
  error?: unknown;
}

const jsonOf = async (response: Response): Promise<GoogleAnswer> =>
  Object(await response.json().catch(() => null)) as GoogleAnswer;

const tokenFailures: Record<string, MailFailure> = {
  invalid_grant: "cut",
  invalid_client: "client",
  unauthorized_client: "client",
};

const tokenFailureOf = (status: number, error: unknown): MailFailure =>
  status >= 500 || status === 429 ? "unreachable" : (tokenFailures[String(error)] ?? "refused");

// Nothing was handed over yet: without an answer, the mail surely did not go out.
const accessTokenOf = async (
  { fetch, signal }: GmailDeps,
  { refreshToken, client }: MailAccount,
): Promise<{ token: string } | { failure: MailFailure }> => {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: client.id,
    client_secret: client.secret,
  });
  const response = await fetch(tokenUrl, { method: "POST", body, signal, redirect: "error" }).catch(
    () => null,
  );
  if (!response) return { failure: "unreachable" };
  const { access_token: token, error } = await jsonOf(response);
  if (response.ok && typeof token === "string") return { token };
  return { failure: tokenFailureOf(response.status, error) };
};

const limited = new Set([
  "dailyLimitExceeded",
  "rateLimitExceeded",
  "userRateLimitExceeded",
  "RESOURCE_EXHAUSTED",
]);
const off = new Set(["accessNotConfigured", "SERVICE_DISABLED"]);

// Every reason Google gives, wherever it puts it.
const reasonsOf = (error: unknown): unknown[] => {
  const { errors, details, status } = Object(error) as {
    errors?: unknown;
    details?: unknown;
    status?: unknown;
  };
  const listed = [errors, details].flat().map((one) => (Object(one) as { reason?: unknown }).reason);
  return [status, ...listed];
};

const refusalOf = (status: number, error: unknown): MailFailure => {
  const reasons = reasonsOf(error).map(String);
  if (reasons.some((reason) => off.has(reason))) return "apiOff";
  return status === 429 || reasons.some((reason) => limited.has(reason)) ? "limit" : "refused";
};

const isGooglesFault = (status: number): boolean => status >= 500 || status === 408;

// Handed over: without an answer, or with a failure of Google's, it may have gone out all the same.
const handOver = async ({ fetch, signal }: GmailDeps, token: string, message: string): Promise<Handed> => {
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "message/rfc822" };
  const init = { method: "POST", headers, body: message, signal, redirect: "error" } as const;
  const response = await fetch(sendUrl, init).catch(() => null);
  if (response?.ok) return { state: "sent" };
  if (!response || isGooglesFault(response.status)) return { state: "unknown" };
  return failed(refusalOf(response.status, (await jsonOf(response)).error));
};

export const sendThroughGmail = async (
  deps: GmailDeps,
  account: MailAccount,
  message: string,
): Promise<Handed> => {
  const access = await accessTokenOf(deps, account);
  return "failure" in access ? failed(access.failure) : handOver(deps, access.token, message);
};

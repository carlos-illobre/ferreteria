// Tests only (CU-28, ADR-0062): a test app whose person holds secrets.manage and confirmed who acts, in an installation that sends, with an invented Google for the business Gmail:
// it knows one project's keys, trades one made-up code, keeps what it was given back and takes mails as the module's invented Gmail. Nothing reaches Google. Every key, token and
// address is made up.
import { vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { onServerAs } from "@backend/app/onServerAs";
import { postJson } from "@backend/app/postJson";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { testApp, type TestApp } from "@backend/app/testApp";
import {
  fakeGmail,
  madeUpAccount,
  type FakeGmail,
  type GmailAnswers,
} from "@modules/mailer/server/mailerFixtures";
import type { MailData } from "@shared/mail/types";
import { gmailSendScope } from "./mailGoogle";

export const { address: mailbox, client: madeUpClient, refreshToken: madeUpRefresh } = madeUpAccount;
export const madeUpCode = "codigo-de-prueba";

// Who chooses the account at Google and what they accept.
export interface MailConsent {
  email?: string;
  isVerified?: boolean;
  scope?: string | undefined;
  refreshToken?: string | undefined;
}

export interface FakeMailGoogle extends FakeGmail {
  consent: MailConsent;
  nonce: string;
  revoked: string[];
  // What Google answers to the test of the keys; by default, as it does.
  onTest: (() => Response | Promise<Response>) | null;
}

const usualConsent = {
  ...{ email: mailbox, isVerified: true, refreshToken: madeUpRefresh },
  scope: `openid ${gmailSendScope}`,
};

const encoded = (part: object): string => Buffer.from(JSON.stringify(part)).toString("base64url");

const idToken = ({ consent, nonce }: FakeMailGoogle): string => {
  const now = Math.floor(Date.now() / 1000);
  const { email, isVerified } = { ...usualConsent, ...consent };
  const claims = {
    iss: "https://accounts.google.com",
    aud: madeUpClient.id,
    sub: "id-de-google-de-prueba",
    email,
    email_verified: isVerified,
    ...{ nonce, iat: now, exp: now + 3600 },
  };
  return `${encoded({ alg: "RS256", kid: "de-prueba" })}.${encoded(claims)}.ZmlybWE`;
};

const oauthError = (error: string, status = 400): Response => Response.json({ error }, { status });

const isMine = (body: URLSearchParams, headers: Headers): boolean => {
  const basic = `Basic ${btoa(`${encodeURIComponent(madeUpClient.id)}:${madeUpClient.secret}`)}`;
  return body.get("client_secret") === madeUpClient.secret || headers.get("Authorization") === basic;
};

const granted = (google: FakeMailGoogle): Response => {
  const { scope, refreshToken } = { ...usualConsent, ...google.consent };
  return Response.json({
    ...{
      access_token: "acceso-del-canje",
      token_type: "Bearer",
      expires_in: 3599,
      id_token: idToken(google),
    },
    ...{ scope, refresh_token: refreshToken },
  });
};

const traded = (
  google: FakeMailGoogle,
  body: URLSearchParams,
  headers: Headers,
): Response | Promise<Response> => {
  if (google.onTest && body.get("code") === "prueba") return google.onTest();
  if (!isMine(body, headers)) return oauthError("invalid_client", 401);
  return body.get("code") === madeUpCode ? granted(google) : oauthError("invalid_grant");
};

const revoked = (google: FakeMailGoogle, body: URLSearchParams): Response => {
  google.revoked.push(String(body.get("token")));
  return Response.json({});
};

export const fakeMailGoogle = (consent: MailConsent = {}, answers: GmailAnswers = {}): FakeMailGoogle => {
  const gmail = fakeGmail(answers);
  const google: FakeMailGoogle = {
    ...gmail,
    ...{ consent, nonce: "", revoked: [], onTest: null },
    fetch: async (input, init) => {
      const body = new URLSearchParams(String(init?.body));
      if (String(input) === "https://oauth2.googleapis.com/revoke") return revoked(google, body);
      const isCode = body.get("grant_type") === "authorization_code";
      return isCode ? traded(google, body, new Headers(init?.headers)) : gmail.fetch(input, init);
    },
  };
  return google;
};

export interface MailTest {
  app: TestApp;
  google: FakeMailGoogle;
  post: (action: string, body?: object) => Promise<Response>;
  shown: () => Promise<MailData>;
  // The whole way, as the browser does it: where the return ends.
  connect: () => Promise<string | null>;
  notices: () => Promise<string[]>;
}

export const mailTest = async (
  { consent, answers }: { consent?: MailConsent; answers?: GmailAnswers } = {},
  environment = "produccion",
): Promise<MailTest> => {
  onServerAs(environment);
  const google = fakeMailGoogle(consent, answers);
  vi.stubGlobal("fetch", google.fetch);
  const app = await testApp();
  await confirmedNow(app);
  await app.db.updateTable("authorized_user").set({ name: "Usuario de prueba" }).execute();
  const post: MailTest["post"] = (action, body = {}) => app.request(`/api/mail/${action}`, postJson(body));
  return {
    ...{ app, google, post },
    shown: async () => (await (await app.request("/api/mail/mail")).json()) as MailData,
    connect: async () => {
      const { url } = (await (await post("connect")).json()) as { url: string };
      const asked = new URL(url).searchParams;
      google.nonce = String(asked.get("nonce"));
      const back = await app.request(`/api/mail/callback?code=${madeUpCode}&state=${asked.get("state")}`);
      return back.headers.get("Location");
    },
    notices: async () => {
      const now = new Date("2026-12-16T15:00:00Z");
      const asked = { permissions: new Set(["secrets.manage"]), now, places: ["secrets" as const] };
      return (await noticesOf(app.db, asked)).map(({ text }) => text);
    },
  };
};

// With the keys of its project loaded and the mailbox connected.
export const connectedMail = async (...asked: Parameters<typeof mailTest>): Promise<MailTest> => {
  const test = await mailTest(...asked);
  await test.post("client", madeUpClient);
  await test.connect();
  return test;
};

// The start alone: what Google was asked for.
export const consentOf = async ({ post, google }: MailTest): Promise<URLSearchParams> => {
  const { url } = (await (await post("connect")).json()) as { url: string };
  const asked = new URL(url).searchParams;
  google.nonce = String(asked.get("nonce"));
  return asked;
};

export const mailActivity = async ({
  app,
}: MailTest): Promise<[string | undefined, string, string | null][]> =>
  (await entriesOf(app.db)).map((entry) => [phraseOf(entry), entry.outcome, entry.outcomeCode]);

export const secretOf = (
  { app }: MailTest,
  name: "mail-token" | "mail-client-secret" | "drive-token",
): Promise<string | undefined> => readSecret(secretsDirOf(app.filesDir), name, {});

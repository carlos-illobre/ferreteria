// Tests only (plan C8): Google's side of «Conectar Google Drive», invented, over C7's invented Drive. Its token
// endpoint trades the one made-up code for an ID token of `account` and the made-up tokens, its revocation endpoint
// keeps what it was given, and the rest is fakeDrive. The whole connection runs as the browser does it: the start
// with the test's session, Google's redirect back with the code, the return. Every token, id and account is made up.
import { vi } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import {
  fakeAccessToken,
  fakeDrive,
  fakeGoogleEnv,
  fakeRefreshToken,
  type FakeDrive,
} from "./drive/driveFixtures";
import { driveFileScope } from "./driveGoogle";

export const ownerEmail = "usuario1@ejemplo.com";
export const fakeCode = "codigo-de-prueba";

// The server's env when the copies are configured (ADR-0048 §2).
export const backupEnv = {
  ...fakeGoogleEnv,
  BACKUP_APP: "ferrebress",
  BACKUP_ENVIRONMENT: "pruebas",
  OWNER_EMAIL: ownerEmail,
};

// Who signs in at Google and what they accept.
export interface GoogleConsent {
  email?: string;
  isVerified?: boolean;
  // false: the person unticked Drive in Google's consent.
  hasDriveFile?: boolean;
  hasRefreshToken?: boolean;
  // false: Google's answer leaves out the scopes it granted.
  listsScopes?: boolean;
}

export interface FakeGoogle {
  drive: FakeDrive;
  consent: GoogleConsent;
  // The nonce of the start, which Google puts in its ID token.
  nonce: string;
  // Each code traded, and each token given back.
  traded: URLSearchParams[];
  revoked: string[];
  fetch: typeof fetch;
}

const encoded = (part: object): string => Buffer.from(JSON.stringify(part)).toString("base64url");

const idToken = ({ consent, nonce }: FakeGoogle): string => {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://accounts.google.com",
    aud: fakeGoogleEnv.GOOGLE_CLIENT_ID,
    sub: "id-de-google-de-prueba",
    email: consent.email ?? ownerEmail,
    email_verified: consent.isVerified ?? true,
    ...{ nonce, iat: now, exp: now + 3600 },
  };
  return `${encoded({ alg: "RS256", kid: "de-prueba" })}.${encoded(claims)}.ZmlybWE`;
};

const scopeOf = ({ hasDriveFile = true, listsScopes = true }: GoogleConsent): { scope?: string } => {
  const scopes = ["openid", "https://www.googleapis.com/auth/userinfo.email"];
  return listsScopes ? { scope: [...scopes, ...(hasDriveFile ? [driveFileScope] : [])].join(" ") } : {};
};

const traded = (google: FakeGoogle, body: URLSearchParams): Response => {
  google.traded.push(body);
  if (body.get("code") !== fakeCode) return Response.json({ error: "invalid_grant" }, { status: 400 });
  return Response.json({
    access_token: fakeAccessToken,
    token_type: "Bearer",
    expires_in: 3599,
    ...scopeOf(google.consent),
    id_token: idToken(google),
    ...(google.consent.hasRefreshToken !== false && { refresh_token: fakeRefreshToken }),
  });
};

const revoked = (google: FakeGoogle, body: URLSearchParams): Response => {
  const token = String(body.get("token"));
  google.revoked.push(token);
  const isKnown = (token === fakeRefreshToken || token === fakeAccessToken) && !google.drive.revoked;
  google.drive.revoked = true;
  return isKnown ? Response.json({}) : Response.json({ error: "invalid_token" }, { status: 400 });
};

export const fakeGoogle = (consent: GoogleConsent = {}): FakeGoogle => {
  const drive = fakeDrive();
  const google: FakeGoogle = {
    ...{ drive, consent, nonce: "", traded: [], revoked: [] },
    fetch: async (input, init = {}) => {
      const url = String(input);
      const body = new URLSearchParams(String(init.body));
      if (url === "https://oauth2.googleapis.com/revoke") return revoked(google, body);
      const isCode =
        url === "https://oauth2.googleapis.com/token" && body.get("grant_type") === "authorization_code";
      return isCode ? traded(google, body) : drive.fetch(input, init);
    },
  };
  return google;
};

// The server's env and Google, both invented, for one test.
export const useFakeGoogle = (
  consent: GoogleConsent = {},
  env: Record<string, string> = backupEnv,
): FakeGoogle => {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  const google = fakeGoogle(consent);
  vi.stubGlobal("fetch", google.fetch);
  return google;
};

export interface DriveConnectRun {
  start: Response;
  // Where the browser was sent: Google's consent.
  consent: URL;
  callback: Response;
}

// The screen asks with the test's session and the browser goes to Google, which will sign its ID token with the
// start's nonce.
export const startConnect = async (
  app: Pick<TestApp, "request">,
  google: FakeGoogle,
): Promise<{ start: Response; consent: URL }> => {
  const start = await app.request("/api/backup/drive/connect", { method: "POST" });
  const consent = new URL(((await start.clone().json()) as { url: string }).url);
  google.nonce = String(consent.searchParams.get("nonce"));
  return { start, consent };
};

// Google sends the browser back: by default with the code and the start's state.
export const backFromGoogle = (
  app: Pick<TestApp, "request">,
  consent: URL,
  query = `code=${fakeCode}&state=${consent.searchParams.get("state")}`,
): Promise<Response> => app.request(`/api/backup/drive/callback?${query}`);

export const connectThroughGoogle = async (
  app: Pick<TestApp, "request">,
  google: FakeGoogle,
): Promise<DriveConnectRun> => {
  const { start, consent } = await startConnect(app, google);
  return { start, consent, callback: await backFromGoogle(app, consent) };
};

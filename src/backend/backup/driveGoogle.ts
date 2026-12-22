// Google's side of «Conectar Google Drive» (ADR-0048 §3.1 and §3.2, RF-CF-08; ADR-0031 §1): the OpenID Connect code
// flow with the sign-in's client, PKCE, state and nonce, asking for openid, email and drive.file with a refresh token
// (access_type=offline, prompt=consent; no login_hint, which would tell the browser the owner's account). The server
// trades the code straight with Google, so nobody sees the refresh token; the ID token comes from Google's token
// endpoint over TLS. Revoking is how what was received is given back. Tokens never reach a log, an error nor an answer.
import {
  authorizationCodeGrant,
  buildAuthorizationUrl,
  calculatePKCECodeChallenge,
  Configuration,
  customFetch,
  randomNonce,
  randomPKCECodeVerifier,
  randomState,
} from "openid-client";
import type { BackupConfig } from "./backupConfig";
import type { DriveConnectChecks } from "./driveConnectStates";
import { driveFetch, type DriveDeps } from "./drive/driveFetch";

const server = {
  issuer: "https://accounts.google.com",
  authorization_endpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  token_endpoint: "https://oauth2.googleapis.com/token",
};
const revokeUrl = "https://oauth2.googleapis.com/revoke";
export const driveFileScope = "https://www.googleapis.com/auth/drive.file";

type Client = BackupConfig["client"];

const configOf = (client: Client, fetch?: typeof globalThis.fetch): Configuration => {
  const config = new Configuration(server, client.id, client.secret);
  if (fetch) config[customFetch] = (url, options) => fetch(url, options as RequestInit);
  return config;
};

const consentUrl = async (
  client: Client,
  redirectUri: string,
): Promise<{ url: string; checks: DriveConnectChecks }> => {
  const checks = { state: randomState(), nonce: randomNonce(), verifier: randomPKCECodeVerifier() };
  const url = buildAuthorizationUrl(configOf(client), {
    redirect_uri: redirectUri,
    scope: `openid email ${driveFileScope}`,
    access_type: "offline",
    prompt: "consent",
    code_challenge: await calculatePKCECodeChallenge(checks.verifier),
    code_challenge_method: "S256",
    state: checks.state,
    nonce: checks.nonce,
  });
  return { url: url.href, checks };
};

// What Google gave: the verified email (undefined if Google did not verify it), the tokens and whether the person
// left drive.file ticked (Google lets them untick it).
export interface DriveGrant {
  email: string | undefined;
  accessToken: string;
  refreshToken: string | undefined;
  hasDriveFile: boolean;
}

export interface DriveCode {
  client: Client;
  fetch: typeof globalThis.fetch;
  currentUrl: URL;
  checks: DriveConnectChecks;
}

// Throws when the return does not match the checks, or the person cancelled at Google.
const exchange = async ({ client, fetch, currentUrl, checks }: DriveCode): Promise<DriveGrant> => {
  const tokens = await authorizationCodeGrant(configOf(client, fetch), currentUrl, {
    pkceCodeVerifier: checks.verifier,
    expectedState: checks.state,
    expectedNonce: checks.nonce,
    idTokenExpected: true,
  });
  const claims = tokens.claims();
  const email = claims?.["email_verified"] === true ? claims["email"] : undefined;
  return {
    email: typeof email === "string" ? email.toLowerCase() : undefined,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
    hasDriveFile: (tokens.scope ?? "").split(" ").includes(driveFileScope),
  };
};

// Gives a token back to Google, which ends the whole grant. As far as it can: a token Google no longer knows (400) is
// already given back, and without an answer there is nothing else to do; the caller forgets it either way.
const revoke = async (deps: DriveDeps, token: string): Promise<void> => {
  const init = { method: "POST", body: new URLSearchParams({ token }) };
  await driveFetch(deps, { url: revokeUrl, init, ok: [200, 400] }).catch(() => undefined);
};

export const driveGoogle = { consentUrl, exchange, revoke };

// Google's side of «Conectar Google Drive» (ADR-0048 §3.1 and §3.2, RF-CF-08; ADR-0031 §1): the sign-in module's
// OpenID Connect code flow (PKCE, state and nonce) with the sign-in's client, asking for openid, email and drive.file
// with a refresh token (access_type=offline; prompt=select_account consent, so another Drive goes with another account; no login_hint, which would tell the browser the owner's
// account). The server trades the code straight with Google, so nobody sees the refresh token; the ID token comes
// from Google's token endpoint over TLS. Revoking is how what was received is given back. Tokens never reach a log,
// an error nor an answer.
import { google } from "@modules/signin/server/google";
import type { BackupConfig } from "./backupConfig";
import type { DriveConnectChecks } from "./driveConnectStates";
import { driveFetch, type DriveDeps } from "./drive/driveFetch";

const revokeUrl = "https://oauth2.googleapis.com/revoke";
export const driveFileScope = "https://www.googleapis.com/auth/drive.file";

type Client = BackupConfig["client"];

const consentUrl = async (
  client: Client,
  redirectUri: string,
): Promise<{ url: string; checks: DriveConnectChecks }> => {
  const params = {
    scope: `openid email ${driveFileScope}`,
    access_type: "offline",
    prompt: "select_account consent",
  };
  const { url, checks } = await google.start(client, redirectUri, params);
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
  const tokens = await google.grant(client, { currentUrl, checks, fetch });
  return {
    email: google.verifiedEmailOf(tokens.claims()),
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

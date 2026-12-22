// Google by the OpenID Connect code flow, on the server (ADR-0031 §1, RF-US-01): openid-client with PKCE, state
// and nonce; only the scopes openid, email and profile (the name, for RF-US-28; none of them sensitive). To confirm
// a change of power (RF-US-29, ADR-0047 §8) Google asks for the account again (prompt=login, max_age=0) and the
// return is accepted only if that happened just now. The client id and secret come from the host (signinSetup:
// the server's env, never in the repository). Google's endpoints are fixed, so nothing is fetched to start; the ID token comes
// straight from Google's token endpoint over TLS, where OIDC needs no signature check.
import {
  authorizationCodeGrant,
  buildAuthorizationUrl,
  calculatePKCECodeChallenge,
  Configuration,
  randomNonce,
  randomPKCECodeVerifier,
  randomState,
} from "openid-client";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { signinSetup } from "@backend/app/signin";
import { SigninError } from "@modules/signin/server/signinError";
import { securityLimits } from "@shared/security/securityLimits";

// What the return from Google must match; the browser keeps it in a cookie meanwhile.
export interface GoogleChecks {
  state: string;
  nonce: string;
  verifier: string;
}

const server = {
  issuer: "https://accounts.google.com",
  authorization_endpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  token_endpoint: "https://oauth2.googleapis.com/token",
};

const configOf = (c: Context<AppEnv>): Configuration => {
  const client = signinSetup.googleClientOf(c);
  if (!client) throw new SigninError(503, "google_not_configured", "Google sign-in is not configured.");
  return new Configuration(server, client.id, client.secret);
};

// How far auth_time may be from now: «de este minuto».
const freshMs = securityLimits.googleFreshSeconds * 1000;

const prompts = { signIn: { prompt: "select_account" }, confirm: { prompt: "login", max_age: "0" } };

const start = async (
  c: Context<AppEnv>,
  redirectUri: string,
  purpose: keyof typeof prompts = "signIn",
): Promise<{ url: URL; checks: GoogleChecks }> => {
  const checks = { state: randomState(), nonce: randomNonce(), verifier: randomPKCECodeVerifier() };
  const url = buildAuthorizationUrl(configOf(c), {
    redirect_uri: redirectUri,
    scope: "openid email profile",
    code_challenge: await calculatePKCECodeChallenge(checks.verifier),
    code_challenge_method: "S256",
    state: checks.state,
    nonce: checks.nonce,
    ...prompts[purpose],
  });
  return { url, checks };
};

type Claims = ReturnType<Awaited<ReturnType<typeof authorizationCodeGrant>>["claims"]>;

// Throws when the answer does not match the checks (forged, replayed, cancelled).
const claimsOf = async (c: Context<AppEnv>, currentUrl: URL, checks: GoogleChecks): Promise<Claims> => {
  const tokens = await authorizationCodeGrant(configOf(c), currentUrl, {
    pkceCodeVerifier: checks.verifier,
    expectedState: checks.state,
    expectedNonce: checks.nonce,
    idTokenExpected: true,
  });
  return tokens.claims();
};

const verifiedEmail = (claims: Claims): string | undefined =>
  claims?.["email_verified"] === true && typeof claims["email"] === "string"
    ? claims["email"].toLowerCase()
    : undefined;

// Who came back from Google: the verified email and, when the profile has one, the name (at most 100 letters);
// undefined if Google did not verify the email.
export interface GoogleAccount {
  email: string;
  name: string | null;
}

const nameOf = (name: unknown): string | null =>
  typeof name === "string" && name.trim() !== "" ? name.trim().slice(0, 100) : null;

const accountOf = async (
  c: Context<AppEnv>,
  currentUrl: URL,
  checks: GoogleChecks,
): Promise<GoogleAccount | undefined> => {
  const claims = await claimsOf(c, currentUrl, checks);
  const email = verifiedEmail(claims);
  return email ? { email, name: nameOf(claims?.["name"]) } : undefined;
};

// The verified email, only if Google asked for the account just now (auth_time within a minute of now).
const freshEmailOf = async (
  c: Context<AppEnv>,
  currentUrl: URL,
  checks: GoogleChecks,
): Promise<string | undefined> => {
  const now = c.var.clock();
  const claims = await claimsOf(c, currentUrl, checks);
  const at = claims?.auth_time;
  const isFresh = typeof at === "number" && Math.abs(now.getTime() - at * 1000) <= freshMs;
  return isFresh ? verifiedEmail(claims) : undefined;
};

export const google = { start, accountOf, freshEmailOf };

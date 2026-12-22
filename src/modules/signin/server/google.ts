// Google's OpenID Connect code flow, on the server (ADR-0031 §1): openid-client with PKCE, state and nonce, against
// Google's fixed endpoints (nothing is fetched to start). The ID token comes straight from Google's token endpoint over
// TLS, where OIDC needs no signature check. The module's sign-in and confirmation use it, and so may the host for its
// own grants of the same client (another scope, a refresh token): the caller says what to ask for. Tokens never reach a
// log, an error nor an answer.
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

// The OAuth client the host gives (googleClientOf).
export interface GoogleClient {
  id: string;
  secret: string;
}

// What the return from Google must match; kept until it comes back.
export interface GoogleChecks {
  state: string;
  nonce: string;
  verifier: string;
}

// What Google answered: its tokens and the ID token's claims.
export type GoogleTokens = Awaited<ReturnType<typeof authorizationCodeGrant>>;
export type GoogleClaims = ReturnType<GoogleTokens["claims"]>;

export interface GoogleReturn {
  // The address Google sent the browser back to, with its query.
  currentUrl: URL;
  checks: GoogleChecks;
  // How to reach Google's token endpoint; the global fetch if none.
  fetch?: typeof globalThis.fetch;
}

const server = {
  issuer: "https://accounts.google.com",
  authorization_endpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  token_endpoint: "https://oauth2.googleapis.com/token",
};

const configOf = (client: GoogleClient, fetch?: typeof globalThis.fetch): Configuration => {
  const config = new Configuration(server, client.id, client.secret);
  if (fetch) config[customFetch] = (url, options) => fetch(url, options as RequestInit);
  return config;
};

// Google's address for this client, coming back to redirectUri, with the caller's parameters (scope, prompt…).
const start = async (
  client: GoogleClient,
  redirectUri: string,
  params: Record<string, string>,
): Promise<{ url: URL; checks: GoogleChecks }> => {
  const checks = { state: randomState(), nonce: randomNonce(), verifier: randomPKCECodeVerifier() };
  const url = buildAuthorizationUrl(configOf(client), {
    redirect_uri: redirectUri,
    ...params,
    code_challenge: await calculatePKCECodeChallenge(checks.verifier),
    code_challenge_method: "S256",
    state: checks.state,
    nonce: checks.nonce,
  });
  return { url, checks };
};

// Throws when the return does not match the checks (forged, replayed, cancelled at Google).
const grant = async (
  client: GoogleClient,
  { currentUrl, checks, fetch }: GoogleReturn,
): Promise<GoogleTokens> =>
  authorizationCodeGrant(configOf(client, fetch), currentUrl, {
    pkceCodeVerifier: checks.verifier,
    expectedState: checks.state,
    expectedNonce: checks.nonce,
    idTokenExpected: true,
  });

// The email, in lower case, only if Google verified it.
const verifiedEmailOf = (claims: GoogleClaims): string | undefined =>
  claims?.["email_verified"] === true && typeof claims["email"] === "string"
    ? claims["email"].toLowerCase()
    : undefined;

export const google = { start, grant, verifiedEmailOf };

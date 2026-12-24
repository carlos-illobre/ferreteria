// Tests only (ADR-0046): Google replaced by an invented token endpoint (no network), and the whole sign-in as the
// browser does it: the start, Google's redirect back with a code, the return. It goes through whatever routes the host
// mounts (`GoogleBrowser`): the module's test host or an application's own server. What it answers is only what Google
// documents for these scopes: it says nothing of when the person last signed in (no auth_time; ADR-0031 §1).
import { vi } from "vitest";

export interface GoogleSignIn {
  // Who Google says signed in.
  email: string;
  // The name of the Google profile; none by default.
  name?: unknown;
  isVerified?: boolean;
  device?: string;
  // The client's address.
  ip?: string;
  // Tampering with the return: another state, an ID token for another sign-in, no cookie of the start.
  state?: string;
  nonce?: string;
  hasStartCookie?: boolean;
}

export interface GoogleRun {
  start: Response;
  // Where Google was asked to send the browser back.
  authorization: URL;
  callback: Response;
  tokenRequests: URLSearchParams[];
}

// Where the host mounts the module's Google operations.
export interface GoogleBrowser {
  request: (path: string, init: RequestInit) => Response | Promise<Response>;
  paths: { start: string; callback: string };
}

export const madeUpGoogleClient = {
  id: "made-up-client.apps.googleusercontent.com",
  secret: "made-up-secret",
};
const encoded = (part: object): string => Buffer.from(JSON.stringify(part)).toString("base64url");

// Google's ID token for this client; its signature is not checked (it comes straight from Google over TLS).
const idToken = (run: GoogleSignIn, nonce: string): string => {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://accounts.google.com",
    aud: madeUpGoogleClient.id,
    sub: "made-up-google-id",
    email: run.email,
    email_verified: run.isVerified ?? true,
    ...("name" in run ? { name: run.name } : {}),
    nonce: run.nonce ?? nonce,
    iat: now,
    exp: now + 3600,
  };
  return `${encoded({ alg: "RS256", kid: "made-up" })}.${encoded(claims)}.c2lnbmF0dXJl`;
};

// Google's token endpoint answers each code with an ID token of `run`.
export const fakeGoogle = (run: GoogleSignIn, nonce: () => string): URLSearchParams[] => {
  const tokenRequests: URLSearchParams[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: URL, init: RequestInit) => {
      tokenRequests.push(new URLSearchParams(String(init.body)));
      const token = idToken(run, nonce());
      return Response.json({
        access_token: "made-up",
        token_type: "Bearer",
        expires_in: 3600,
        id_token: token,
      });
    }),
  );
  return tokenRequests;
};

// The browser's request, from the client's address, with only the cookie given.
const fromBrowser = (run: GoogleSignIn, cookie: string): RequestInit => ({
  headers: { Cookie: cookie, "X-Forwarded-For": run.ip ?? "203.0.113.1" },
});

const cookieOf = (start: Response): string => start.headers.getSetCookie().join("").replace(/;.*/, "");

// Google sends the browser back with a code and the start's state (or the run's).
const backFromGoogle = async (
  browser: GoogleBrowser,
  { run, authorization, cookie }: { run: GoogleSignIn; authorization: URL; cookie: string },
): Promise<Response> => {
  const state = run.state ?? authorization.searchParams.get("state");
  const query = `code=made-up-code&state=${state}`;
  return browser.request(`${browser.paths.callback}?${query}`, fromBrowser(run, cookie));
};

export const signInWithGoogle = async (browser: GoogleBrowser, run: GoogleSignIn): Promise<GoogleRun> => {
  let nonce = "";
  const tokenRequests = fakeGoogle(run, () => nonce);
  const start = await browser.request(
    `${browser.paths.start}?device=${run.device ?? "phone"}`,
    fromBrowser(run, ""),
  );
  const authorization = new URL(start.headers.get("Location") ?? "about:blank");
  nonce = authorization.searchParams.get("nonce") ?? "";
  const cookie = run.hasStartCookie === false ? "" : cookieOf(start);
  const callback = await backFromGoogle(browser, { run, authorization, cookie });
  return { start, authorization, callback, tokenRequests };
};

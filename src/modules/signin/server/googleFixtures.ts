// Tests only (ADR-0046): Google replaced by an invented token endpoint (no network), and the whole sign-in as the
// browser does it: the start, Google's redirect back with a code, the return. Also confirming a session with Google
// (RF-US-29), started by the browser's own session. It goes through whatever routes the host mounts (`GoogleBrowser`):
// the module's test host or an application's own server.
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
  // When Google asked for the account, in seconds (the ID token's auth_time); none by default.
  authTime?: number | undefined;
}

// Confirming: the screen to go back to, and the session the browser carries back: the one that started it, none,
// or another one (its Cookie).
export interface GoogleConfirm extends GoogleSignIn {
  back?: string;
  hasSession?: boolean;
  returnSession?: string;
}

export interface GoogleRun {
  start: Response;
  // Where Google was asked to send the browser back.
  authorization: URL;
  callback: Response;
  tokenRequests: URLSearchParams[];
}

// Where the host mounts the module's Google operations, and the session cookie of the browser that confirms.
export interface GoogleBrowser {
  request: (path: string, init: RequestInit) => Response | Promise<Response>;
  paths: { start: string; callback: string; confirm: string };
  session: string;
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
    ...(run.authTime === undefined ? {} : { auth_time: run.authTime }),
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

// What the browser carries back: the start's cookie and, unless it lost it, the session.
const returnCookie = (browser: GoogleBrowser, start: Response, run: GoogleConfirm): string =>
  [cookieOf(start), ...(run.hasSession === false ? [] : [run.returnSession ?? browser.session])].join("; ");

// The screen asks with the browser's session and gets Google's address.
const confirmStart = async (
  browser: GoogleBrowser,
  run: GoogleConfirm,
): Promise<{ start: Response; authorization: URL }> => {
  const body = JSON.stringify({ back: run.back ?? "/admin" });
  const headers = {
    "Content-Type": "application/json",
    Cookie: browser.session,
    "X-Forwarded-For": run.ip ?? "203.0.113.1",
  };
  const start = await browser.request(browser.paths.confirm, { method: "POST", body, headers });
  const { url } = start.ok ? ((await start.clone().json()) as { url: string }) : { url: "about:blank" };
  return { start, authorization: new URL(url) };
};

export const confirmWithGoogle = async (browser: GoogleBrowser, run: GoogleConfirm): Promise<GoogleRun> => {
  let nonce = "";
  const tokenRequests = fakeGoogle(run, () => nonce);
  const { start, authorization } = await confirmStart(browser, run);
  nonce = authorization.searchParams.get("nonce") ?? "";
  const callback = await backFromGoogle(browser, {
    run,
    authorization,
    cookie: returnCookie(browser, start, run),
  });
  return { start, authorization, callback, tokenRequests };
};

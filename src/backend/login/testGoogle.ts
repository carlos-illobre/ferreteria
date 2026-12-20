// The harness of the Google tests (ADR-0046): Google replaced by an invented token endpoint (no network), and the
// whole sign-in as the browser does it: the start, Google's redirect back with a code, the return. Also confirming a
// change of power with Google (RF-US-29), started by the test's own session.
import { vi } from "vitest";
import { testSessionCookie, type TestApp } from "@backend/app/testApp";

export interface GoogleSignIn {
  // Who Google says signed in.
  email: string;
  // The name of the Google profile; none by default.
  name?: unknown;
  isVerified?: boolean;
  device?: string;
  // The client's address, as Caddy writes it.
  ip?: string;
  // Tampering with the return: another state, an ID token for another sign-in, no cookie of the start.
  state?: string;
  nonce?: string;
  hasStartCookie?: boolean;
  // When Google asked for the account, in seconds (the ID token's auth_time); none by default.
  authTime?: number | undefined;
}

// Confirming: the screen to go back to, and the session the browser carries back: the test's that started it, none,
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

const clientId = "made-up-client.apps.googleusercontent.com";
const encoded = (part: object): string => Buffer.from(JSON.stringify(part)).toString("base64url");

// Google's ID token for this client; its signature is not checked (it comes straight from Google over TLS).
const idToken = (run: GoogleSignIn, nonce: string): string => {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://accounts.google.com",
    aud: clientId,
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

// The client of A6, made up; Google's token endpoint answers each code with an ID token of `run`.
export const fakeGoogle = (run: GoogleSignIn, nonce: () => string): URLSearchParams[] => {
  vi.stubEnv("GOOGLE_CLIENT_ID", clientId);
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "made-up-secret");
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

// The browser's request, from the client's address as Caddy writes it, with only the cookie given.
const fromBrowser = (run: GoogleSignIn, cookie: string): RequestInit => ({
  headers: { Cookie: cookie, "X-Forwarded-For": run.ip ?? "203.0.113.1" },
});

const startOf = async ({ request }: TestApp, run: GoogleSignIn): Promise<Response> =>
  request(`/api/login/google?device=${run.device ?? "phone"}`, fromBrowser(run, ""));

export const signInWithGoogle = async (app: TestApp, run: GoogleSignIn): Promise<GoogleRun> => {
  let nonce = "";
  const tokenRequests = fakeGoogle(run, () => nonce);
  const start = await startOf(app, run);
  const authorization = new URL(start.headers.get("Location") ?? "about:blank");
  nonce = authorization.searchParams.get("nonce") ?? "";
  const state = run.state ?? authorization.searchParams.get("state");
  const startCookie =
    run.hasStartCookie === false ? "" : start.headers.getSetCookie().join("").replace(/;.*/, "");
  const callback = await app.request(
    `/api/login/google/callback?code=made-up-code&state=${state}`,
    fromBrowser(run, startCookie),
  );
  return { start, authorization, callback, tokenRequests };
};

const cookieOf = (start: Response): string => start.headers.getSetCookie().join("").replace(/;.*/, "");

// What the browser carries back: the start's cookie and, unless it lost it, the session.
const returnCookie = (start: Response, run: GoogleConfirm): string =>
  [cookieOf(start), ...(run.hasSession === false ? [] : [run.returnSession ?? testSessionCookie])].join("; ");

// The screen asks with the test's session, from the app itself, and gets Google's address.
const confirmStart = async (
  app: TestApp,
  run: GoogleConfirm,
): Promise<{ start: Response; authorization: URL }> => {
  const body = JSON.stringify({ back: run.back ?? "/admin" });
  const headers = { "Content-Type": "application/json", "X-Forwarded-For": run.ip ?? "203.0.113.1" };
  const start = await app.request("/api/login/confirm/google", { method: "POST", body, headers });
  const { url } = start.ok ? ((await start.clone().json()) as { url: string }) : { url: "about:blank" };
  return { start, authorization: new URL(url) };
};

export const confirmWithGoogle = async (app: TestApp, run: GoogleConfirm): Promise<GoogleRun> => {
  let nonce = "";
  const tokenRequests = fakeGoogle(run, () => nonce);
  const { start, authorization } = await confirmStart(app, run);
  nonce = authorization.searchParams.get("nonce") ?? "";
  const state = run.state ?? authorization.searchParams.get("state");
  const callback = await app.request(
    `/api/login/google/callback?code=made-up-code&state=${state}`,
    fromBrowser(run, returnCookie(start, run)),
  );
  return { start, authorization, callback, tokenRequests };
};

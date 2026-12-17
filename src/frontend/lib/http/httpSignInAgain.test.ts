// RF-US-10 in the HTTP client, against a fake fetch (ADR-0046): an expired session signs in again over the screen
// and the request that failed goes again, unless the app says that request is not one to repeat.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "./http";
import type { HttpError } from "./HttpError";
import { httpSettings } from "./httpSettings";

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(
    new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } }),
  );
};
const failureOf = (promise: Promise<unknown>): Promise<HttpError> =>
  promise.then(
    () => {
      throw new Error("the request should have failed");
    },
    (error: unknown) => error as HttpError,
  );

beforeEach(() => vi.stubGlobal("fetch", fakeFetch));
afterEach(() => {
  httpSettings.signInAgain = null;
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("signing in again (RF-US-10)", () => {
  it("RF-US-10: once signed in again over the screen, the request that failed goes again, with the same key", async () => {
    const signInAgain = vi.fn(async () => true);
    httpSettings.signInAgain = signInAgain;
    json({ code: "session_expired", message: "Sign in again." }, 401);
    json({ saved: true });
    expect(await http.post("/api/sell/charge", { total: 1500 }, "first-key")).toEqual({ saved: true });
    expect(signInAgain).toHaveBeenCalledWith("/api/sell/charge");
    const [first, again] = fakeFetch.mock.calls.map(([, init]) => init as RequestInit);
    expect(again).toEqual(first);
  });

  it("RF-US-10: a request the app does not repeat (signing in itself) stays «sesión vencida»", async () => {
    httpSettings.signInAgain = async () => false;
    json({ code: "session_expired", message: "Sign in again." }, 401);
    expect(await failureOf(http.get("/api/login/account"))).toMatchObject({ kind: "sessionExpired" });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });
});

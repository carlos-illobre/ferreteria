// S11 NEW-20: a sale that may have been saved is not said not to be: only what the server refused, or never left, was not.
import { afterEach, expect, it, vi } from "vitest";
import { HttpError } from "./HttpError";
import { http } from "./http";
import { reachOf } from "./reachOf";

afterEach(() => vi.unstubAllGlobals());

const failing = async (answer: () => Promise<Response>, isOnline = true): Promise<unknown> => {
  vi.stubGlobal("fetch", answer);
  vi.stubGlobal("navigator", { onLine: isOnline });
  return http.post("/api/sell/charge", {}).catch((error: unknown) => error);
};
const said =
  (status: number, code = "x"): (() => Promise<Response>) =>
  async () =>
    new Response(JSON.stringify({ code, message: "" }), { status });
const cut = async (): Promise<Response> => Promise.reject(new Error("cut"));

it.each([
  ["refused by a rule", said(409, "no_stock"), true, "refused"],
  ["a server that failed (it undoes it)", said(500), true, "failed"],
  ["no network when it was sent", cut, false, "unsent"],
  ["the network fell meanwhile", cut, true, "unknown"],
  ["the proxy without the server", said(502), true, "unknown"],
  ["the first try still running", said(409, "idempotency_in_progress"), true, "unknown"],
  ["the first try left without an answer", said(409, "idempotency_unanswered"), true, "unknown"],
] as const)("S11 NEW-20: %s", async (...[, answer, isOnline, reach]) => {
  const error = await failing(answer, isOnline);
  expect(error).toBeInstanceOf(HttpError);
  expect(reachOf(error)).toBe(reach);
});

it("S11 NEW-20: an error of the page itself never reached the server", () => {
  expect(reachOf(new Error("boom"))).toBe("refused");
});

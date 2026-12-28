// S11 NEW-13: every action says whose it is from the moment it is done: retried, or sent late, when another person is in on
// that page, it still says the first one's, so the server refuses it instead of doing it in the other one's name.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { firstTries } from "./firstTries";
import { http } from "./http";
import { httpSettings } from "./httpSettings";

const fakeFetch = vi.fn<typeof fetch>();
const said = (): (string | null)[] =>
  fakeFetch.mock.calls.map(([, init]) => new Headers(init?.headers).get("X-Account"));
const isIn = (who: string | null | undefined): void => void (httpSettings.whoActs = () => who);

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  fakeFetch.mockImplementation(async () => new Response("{}"));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  isIn(null);
});

it("S11 NEW-13: a retry keeps whose it was; once saved, the key is anybody's", async () => {
  isIn("one");
  fakeFetch.mockRejectedValueOnce(new Error("offline"));
  await expect(http.post("/api/sell/charge", {}, "key")).rejects.toThrow();
  isIn("other");
  await http.post("/api/sell/charge", {}, "key");
  await http.post("/api/sell/charge", {}, "key");
  expect(said()).toEqual(["one", "one", "other"]);
});

it("S11 NEW-13: one that waits before its first try is whose did it", async () => {
  isIn("one");
  firstTries.whose("late");
  isIn("other");
  await http.post("/api/sell/charge", {}, "late");
  expect(said()).toEqual(["one"]);
});

it("the sign-in's own say nobody's, nor any until it is known who is in", async () => {
  isIn("one");
  await http.post("/api/login/signOut", {});
  isIn(null);
  await http.post("/api/sell/charge", {});
  expect(said()).toEqual([null, null]);
});

it("S11 NEW-19: done before knowing who came in, it is of whoever turns out to be, not nobody's for ever", async () => {
  isIn(undefined);
  fakeFetch.mockResolvedValueOnce(new Response("{}", { status: 409 }));
  await expect(http.post("/api/sell/charge", {}, "early")).rejects.toThrow();
  isIn("one");
  await http.post("/api/sell/charge", {}, "early");
  expect(said()).toEqual(["nobody", "one"]);
});

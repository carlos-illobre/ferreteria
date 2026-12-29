// ADR-0060 §2 to §4: what the device asks and sends, and which failures are of one entry.
import { afterEach, expect, it, vi } from "vitest";
import { http } from "@lib/http/http";
import { HttpError } from "@lib/http/HttpError";
import { offlineRequests } from "./offlineRequests";
import { serverContact } from "./serverContact";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const entry = { keyId: "k", position: 1, iv: "i", sealed: "s" };
const failed = (status: number): HttpError =>
  new HttpError({ kind: "saveFailed", status, code: null, message: "x" });

it("this sign-in's key and Vender's settings, always read and never kept by an action", async () => {
  const get = vi.spyOn(http, "get").mockResolvedValue({});
  await offlineRequests.key();
  await offlineRequests.sell();
  expect(get.mock.calls).toEqual([["/api/offline/key"], ["/api/sell/sell"]]);
});

it("RF-SC-13: only what is sealed goes, each try with a key of its own; and the sign-ins with nothing left", async () => {
  const post = vi.spyOn(http, "post").mockResolvedValue({ result: "recorded" });
  const kept = { ...entry, order: 3, heldUntil: 0, operationId: "o", isGoing: true };
  expect(await offlineRequests.send(kept)).toEqual({ result: "recorded" });
  await offlineRequests.close(["k"]);
  expect(post.mock.calls).toEqual([
    ["/api/offline/send", entry],
    ["/api/offline/close", { keyIds: ["k"] }],
  ]);
});

it.each([0, 401, 409, 426, 429, 502, 503])("%i says nothing of this one: it waits", async (status) => {
  vi.spyOn(http, "post").mockRejectedValue(failed(status));
  expect(await offlineRequests.send(entry)).toBeNull();
});

it.each([failed(400), failed(413), failed(500), new Error("bug")])(
  "its own failure is told",
  async (error) => {
    vi.spyOn(http, "post").mockRejectedValue(error);
    await expect(offlineRequests.send(entry)).rejects.toBe(error);
  },
);

it("one that never answers does not keep the others waiting", async () => {
  vi.useFakeTimers();
  vi.spyOn(http, "post").mockReturnValue(new Promise(() => undefined));
  const sending = offlineRequests.send(entry);
  await vi.advanceTimersByTimeAsync(15_000);
  expect(await sending).toBeNull();
  // V-2: it counts as a cut, so the next answer of the server sends it again.
  expect(serverContact.isCut.value).toBe(true);
});

it("V-2: one that was answered in time is no cut later", async () => {
  vi.useFakeTimers();
  serverContact.onAnswer(null);
  vi.spyOn(http, "post").mockResolvedValue({ result: "recorded" });
  await offlineRequests.send(entry);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(serverContact.isCut.value).toBe(false);
});

it("RF-SC-25 RF-SC-36: how many the person takes out, and why", async () => {
  const post = vi.spyOn(http, "post").mockResolvedValue({});
  await offlineRequests.discard(2, "closedAccount");
  expect(post).toHaveBeenCalledWith("/api/offline/discard", { count: 2, why: "closedAccount" });
});

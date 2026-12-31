// ADR-0060 §7: every request says whether the server answered, and its time.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { http } from "./http";
import { httpSettings } from "./httpSettings";

const fakeFetch = vi.fn<typeof fetch>();
const contact = { onAnswer: vi.fn(), onSilence: vi.fn() };

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  httpSettings.contact = contact;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  httpSettings.contact = null;
});

it("an answer, also a refusal, with the time it gave", async () => {
  const headers = { Date: "Wed, 16 Dec 2026 15:00:00 GMT" };
  fakeFetch.mockResolvedValueOnce(Response.json({}, { headers }));
  fakeFetch.mockResolvedValueOnce(Response.json({}, { status: 409 }));
  await http.get("/api/sell/sell");
  await http.get("/api/sell/sell").catch(() => undefined);
  expect(contact.onAnswer.mock.calls).toEqual([[headers.Date], [null]]);
  expect(contact.onSilence).not.toHaveBeenCalled();
});

it("no network, or a proxy that cannot reach the server: there was none", async () => {
  fakeFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  fakeFetch.mockResolvedValueOnce(new Response("", { status: 502 }));
  await http.get("/api/sell/sell").catch(() => undefined);
  await http.get("/api/sell/sell").catch(() => undefined);
  expect(contact.onSilence).toHaveBeenCalledTimes(2);
  expect(contact.onAnswer).not.toHaveBeenCalled();
});

it("RF-GE-09: the server saying that another service failed (a photo not read) is an answer, not a cut", async () => {
  const failed = { code: "reading_failed", message: "The photo could not be read." };
  fakeFetch.mockResolvedValueOnce(Response.json(failed, { status: 502 }));
  await http.get("/api/sell/sell").catch(() => undefined);
  expect(contact.onAnswer).toHaveBeenCalledTimes(1);
  expect(contact.onSilence).not.toHaveBeenCalled();
});

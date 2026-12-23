// The instant an action was first tried, on every action (RF-AU-06, ADR-0050 §4), against a fake fetch: a retry
// with the same key keeps it (the charge that waited for the connection, RF-GE-03), and so does what goes again
// after confirming who acts (RF-US-29), also once the page came back.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "./http";
import { httpSettings } from "./httpSettings";

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(new Response(JSON.stringify(value), { status }));
};
const offline = (): void => {
  fakeFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
};
const actedAtOf = (call: number): string | undefined =>
  (fakeFetch.mock.calls[call]?.[1]?.headers as Record<string, string> | undefined)?.["Acted-At"];
const charged = "2026-12-16T14:00:00.000Z";
const later = (minutes: number): void => {
  vi.setSystemTime(Date.parse(charged) + minutes * 60_000);
};

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(charged));
});
afterEach(() => {
  httpSettings.confirmAgain = null;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("Acted-At (RF-AU-06)", () => {
  it("RF-AU-06: an action carries the instant it is sent; a screen's data does not", async () => {
    json({});
    json({});
    await http.post("/api/sell/charge", {});
    await http.get("/api/sell/sell");
    expect([actedAtOf(0), actedAtOf(1)]).toEqual([charged, undefined]);
  });

  it("RF-AU-06, RF-GE-03: a charge that waited for the connection keeps the instant of «Cobrar»", async () => {
    offline();
    json({ saleId: "s1" });
    await expect(http.post("/api/sell/charge", {}, "charge-key")).rejects.toMatchObject({ kind: "offline" });
    later(90);
    await http.post("/api/sell/charge", {}, "charge-key");
    expect([actedAtOf(0), actedAtOf(1)]).toEqual([charged, charged]);
  });

  it("RF-AU-06: once saved, the instant is not kept any longer (the server has it)", async () => {
    json({});
    json({});
    await http.post("/api/sell/charge", {}, "same-key");
    later(1);
    await http.post("/api/sell/charge", {}, "same-key");
    expect(actedAtOf(1)).toBe("2026-12-16T14:01:00.000Z");
  });

  it("RF-AU-06, RF-US-29: what goes again after confirming keeps the instant of its first try", async () => {
    httpSettings.confirmAgain = async () => {
      later(2);
      return true;
    };
    json({ code: "confirm_needed", message: "Confirm who you are." }, 403);
    json({ given: true });
    await http.post("/api/roles/give", {});
    expect([actedAtOf(0), actedAtOf(1)]).toEqual([charged, charged]);
  });

  it("RF-AU-06, RF-US-29: actions kept while the page went to confirm go again with their own instant", async () => {
    json({});
    later(3);
    await http.again([{ path: "/api/admin/giveRole", body: "{}", key: "key-1", actedAt: charged }]);
    expect(actedAtOf(0)).toBe(charged);
  });

  it("RF-AU-06: a retried upload keeps the instant of its first try too", async () => {
    const photo = new Blob(["webp bytes"], { type: "image/webp" });
    offline();
    json({ fileId: "f1" });
    await expect(http.upload("/api/receive/photo", photo, "photo-key")).rejects.toMatchObject({
      kind: "offline",
    });
    later(5);
    await http.upload("/api/receive/photo", photo, "photo-key");
    expect([actedAtOf(0), actedAtOf(1)]).toEqual([charged, charged]);
  });
});

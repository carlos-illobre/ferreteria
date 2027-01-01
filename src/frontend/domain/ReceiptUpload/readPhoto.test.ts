// Sending a document photo to be read and discarding its reading, against a fake fetch (CU-18; RF-GE-07 to
// RF-GE-09, ADR-0026 §1, ADR-0034 §5).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aiSpend } from "./aiSpend";
import { shrinkImage } from "@lib/image/shrinkImage";
import { discardReading } from "./discardReading";
import { readPhoto } from "./readPhoto";

const shrunk = new Blob(["webp"], { type: "image/webp" });
vi.mock("@lib/image/shrinkImage", () => ({ shrinkImage: vi.fn(async () => shrunk) }));

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(
    new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } }),
  );
};
const sentAt = (call: number): { path: unknown; init: RequestInit; key: string } => {
  const [path, init = {}] = fakeFetch.mock.calls[call] ?? [];
  return { path, init, key: (init.headers as Record<string, string>)["Idempotency-Key"] ?? "" };
};

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  aiSpend.value = "ok";
});
afterEach(() => {
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("readPhoto", () => {
  it("ADR-0026 §1: sends the photo shrunk to WebP to its screen's route and returns the reading", async () => {
    json({ readingId: "r1", document: { total: 1500 }, spend: "ok" });
    const reading = await readPhoto("/api/invoices/read", new Blob(["a big photo"]));
    expect(reading).toEqual({ readingId: "r1", document: { total: 1500 }, spend: "ok" });
    expect(sentAt(0)).toMatchObject({ path: "/api/invoices/read", init: { method: "POST", body: shrunk } });
  });

  it("RF-GE-09 ADR-0034 §5: «Reintentar» with the same photo sends the same key, so it is not paid twice", async () => {
    const photo = new Blob(["photo"]);
    json({ code: "reading_timeout", message: "30 s" }, 504);
    json({ readingId: "r1", document: {}, spend: "ok" });
    json({ readingId: "r2", document: {}, spend: "ok" });
    await expect(readPhoto("/api/invoices/read", photo)).rejects.toMatchObject({ code: "reading_timeout" });
    await readPhoto("/api/invoices/read", photo);
    await readPhoto("/api/invoices/read", new Blob(["another photo"]));
    expect(sentAt(1).key).toBe(sentAt(0).key);
    expect(sentAt(2).key).not.toBe(sentAt(0).key);
  });

  it("RF-GE-09 ADR-0034 §5: left without an answer by a server that died, «Reintentar» is another reading", async () => {
    const photo = new Blob(["photo"]);
    json({ code: "idempotency_unanswered", message: "" }, 409);
    json({ readingId: "r1", document: {}, spend: "ok" });
    await expect(readPhoto("/api/invoices/read", photo)).rejects.toMatchObject({ status: 409 });
    await readPhoto("/api/invoices/read", photo);
    expect(sentAt(1).key).not.toBe(sentAt(0).key);
  });

  it("RF-GE-09: a photo the device cannot open fails before anything is sent", async () => {
    vi.mocked(shrinkImage).mockRejectedValueOnce(new Error("Not an image"));
    await expect(readPhoto("/api/invoices/read", new Blob(["text"]))).rejects.toThrow("Not an image");
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it("RF-GE-08: the answer keeps the month's AI spending current (80 %)", async () => {
    json({ readingId: "r1", document: {}, spend: "near" });
    await readPhoto("/api/expenses/read", new Blob(["photo"]));
    expect(aiSpend.value).toBe("near");
  });

  it("RF-GE-08: a photo refused for the cap reached turns the spending to «over»; other failures do not", async () => {
    json({ code: "reading_failed", message: "No" }, 502);
    await expect(readPhoto("/api/expenses/read", new Blob(["photo"]))).rejects.toThrow();
    expect(aiSpend.value).toBe("ok");
    json({ code: "ai_cap_reached", message: "Tope" }, 409);
    await expect(readPhoto("/api/expenses/read", new Blob(["photo"]))).rejects.toMatchObject({ status: 409 });
    expect(aiSpend.value).toBe("over");
  });
});

describe("discardReading", () => {
  it("RF-GE-07: leaving the screen without confirming tells the server to discard the reading", async () => {
    json({});
    await discardReading("r1");
    expect(sentAt(0)).toMatchObject({ path: "/api/reading/discard", init: { body: '{"readingId":"r1"}' } });
  });
});

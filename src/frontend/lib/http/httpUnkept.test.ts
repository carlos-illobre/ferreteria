// RF-US-29 ADR-0049 §3.1 in the HTTP client, against a fake fetch: an action whose body must never be kept on the
// device (a key) fails at once when the server waits for a confirmation, without asking nor keeping anything; the
// preparation that asks for that confirmation carries nothing and is marked so.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "./http";
import { httpSettings } from "./httpSettings";

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(new Response(JSON.stringify(value), { status }));
};
const confirmNeeded = (): void =>
  json({ code: "confirm_needed", message: "Confirm who you are.", permission: "secrets.manage" }, 403);

beforeEach(() => vi.stubGlobal("fetch", fakeFetch));
afterEach(() => {
  httpSettings.confirmAgain = null;
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("an action that is never kept (ADR-0049 §3.1)", () => {
  it("ADR-0049 §3.1: confirmation needed, it fails at once with confirm_needed; nothing is asked nor kept", async () => {
    const confirmAgain = vi.fn(async () => true);
    httpSettings.confirmAgain = confirmAgain;
    confirmNeeded();
    await expect(
      http.postUnkept("/api/secrets/save", { value: "github_pat_inventado1234" }),
    ).rejects.toMatchObject({
      kind: "saveFailed",
      code: "confirm_needed",
    });
    expect([confirmAgain.mock.calls.length, fakeFetch.mock.calls.length]).toEqual([0, 1]);
  });

  it("ADR-0028 §6: it goes as JSON with its own Idempotency-Key, and answers what the server says", async () => {
    json({ isSaved: true });
    expect(await http.postUnkept("/api/secrets/save", { secret: "x" })).toEqual({ isSaved: true });
    const headers = new Headers(fakeFetch.mock.calls[0]?.[1]?.headers);
    expect([headers.get("Content-Type"), Boolean(headers.get("Idempotency-Key"))]).toEqual([
      "application/json",
      true,
    ]);
  });
});

describe("a preparation (RF-US-29)", () => {
  it("RF-US-29: it carries an empty body, waits for the confirmation marked as a preparation, then goes again", async () => {
    const confirmAgain = vi.fn(async () => true);
    httpSettings.confirmAgain = confirmAgain;
    confirmNeeded();
    json({ isReady: true });
    expect(await http.prepare("/api/secrets/prepare")).toEqual({ isReady: true });
    expect(confirmAgain).toHaveBeenCalledWith([
      expect.objectContaining({ path: "/api/secrets/prepare", body: "{}", isPreparation: true }),
    ]);
  });
});

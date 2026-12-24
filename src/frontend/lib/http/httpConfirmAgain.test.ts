// RF-US-29 in the HTTP client, against a fake fetch (ADR-0047 §8): an action the server keeps until the person
// confirms who acts asks the app to confirm, and goes again as it was once confirmed; cancelled, it stays failed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "./http";
import type { HttpError } from "./HttpError";
import { httpSettings } from "./httpSettings";

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(new Response(JSON.stringify(value), { status }));
};
const confirmNeeded = (): void =>
  json({ code: "confirm_needed", message: "Confirm who you are.", permission: "fixed.giveAdmin" }, 403);
const failureOf = (promise: Promise<unknown>): Promise<HttpError> =>
  promise.then(
    () => {
      throw new Error("the request should have failed");
    },
    (error: unknown) => error as HttpError,
  );

beforeEach(() => vi.stubGlobal("fetch", fakeFetch));
afterEach(() => {
  httpSettings.confirmAgain = null;
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("confirming who acts (RF-US-29)", () => {
  it("RF-US-29: once confirmed, the action goes again as it was, with the same key", async () => {
    const confirmAgain = vi.fn(async () => true);
    httpSettings.confirmAgain = confirmAgain;
    confirmNeeded();
    json({ given: true });
    expect(await http.post("/api/roles/give", { roleId: "admin" }, "first-key")).toEqual({ given: true });
    expect(confirmAgain).toHaveBeenCalledTimes(1);
    const [first, again] = fakeFetch.mock.calls.map(([, init]) => init as RequestInit);
    expect(again).toEqual(first);
  });

  it("RF-US-29: cancelled, the action is not repeated and fails as cancelled, not as a save", async () => {
    httpSettings.confirmAgain = async () => false;
    confirmNeeded();
    const error = await failureOf(http.post("/api/roles/give", {}));
    expect(error).toMatchObject({ kind: "cancelled", status: 403, code: "confirm_needed" });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });

  it("RF-US-29: before the app says how to confirm, it only fails", async () => {
    confirmNeeded();
    expect(await failureOf(http.post("/api/roles/give", {}))).toMatchObject({ code: "confirm_needed" });
  });

  it("RF-US-29: only a JSON action is offered again: never a file nor a read", async () => {
    const confirmAgain = vi.fn(async () => true);
    httpSettings.confirmAgain = confirmAgain;
    confirmNeeded();
    confirmNeeded();
    await failureOf(http.upload("/api/roles/file", new Blob(["x"], { type: "image/webp" })));
    await failureOf(http.get("/api/roles/roles"));
    expect(confirmAgain).not.toHaveBeenCalled();
  });

  it("RF-GE-02: any other refusal is no confirmation", async () => {
    const confirmAgain = vi.fn(async () => true);
    httpSettings.confirmAgain = confirmAgain;
    json({ code: "no_permission", message: "No." }, 403);
    expect(await failureOf(http.post("/api/roles/give", {}))).toMatchObject({ code: "no_permission" });
    expect(confirmAgain).not.toHaveBeenCalled();
  });
});

const keyOf = (call: number): string | undefined =>
  (fakeFetch.mock.calls[call]?.[1]?.headers as Record<string, string> | undefined)?.["Idempotency-Key"];
const pathsSent = (): string[] => fakeFetch.mock.calls.map(([path]) => String(path));

describe("several actions in turn (RF-US-27, RF-US-29)", () => {
  const steps = [
    { path: "/api/admin/takeRole", body: { roleId: "deposito" } },
    { path: "/api/admin/giveRole", body: { roleId: "admin" } },
    { path: "/api/admin/giveRole", body: { roleId: "mostrador" } },
  ];

  it("RF-US-27: each goes once the one before is saved, and says so", async () => {
    json({ roles: [] });
    json({ roles: ["admin"] });
    json({ roles: ["admin", "mostrador"] });
    const saved: unknown[] = [];
    await http.postEach(steps, (body) => saved.push(body));
    expect(pathsSent()).toEqual(steps.map(({ path }) => path));
    expect(saved).toEqual(steps.map(({ body }) => body));
  });

  it("RF-US-27: one that fails stops the ones after it", async () => {
    json({ code: "role_changed", message: "Changed." }, 409);
    const saved = vi.fn();
    await expect(http.postEach(steps, saved)).rejects.toMatchObject({ code: "role_changed" });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
    expect(saved).not.toHaveBeenCalled();
  });

  it("RF-US-29 (audit UI-3): one that waits for a confirmation goes again once confirmed, and then the ones after it", async () => {
    const confirmAgain = vi.fn(async () => true);
    httpSettings.confirmAgain = confirmAgain;
    json({ roles: [] });
    confirmNeeded();
    json({ roles: ["admin"] });
    json({ roles: ["admin", "mostrador"] });
    await http.postEach(steps, () => undefined);
    expect(pathsSent()).toEqual([steps[0]?.path, steps[1]?.path, steps[1]?.path, steps[2]?.path]);
    expect(keyOf(2)).toBe(keyOf(1));
    expect(confirmAgain).toHaveBeenCalledTimes(1);
  });

  it("RF-US-29: not confirmed, it and the ones after it are not made", async () => {
    httpSettings.confirmAgain = async () => false;
    json({ roles: [] });
    confirmNeeded();
    const saved = vi.fn();
    await expect(http.postEach(steps, saved)).rejects.toMatchObject({ kind: "cancelled" });
    expect([saved.mock.calls.length, fakeFetch.mock.calls.length]).toEqual([1, 2]);
  });
});

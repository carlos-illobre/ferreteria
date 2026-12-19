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
    expect(confirmAgain).toHaveBeenCalledWith({
      path: "/api/roles/give",
      body: JSON.stringify({ roleId: "admin" }),
      key: "first-key",
    });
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

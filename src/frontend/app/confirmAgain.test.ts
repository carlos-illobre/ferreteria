// RF-US-29 (ADR-0047 §8) from the app's side, with the real HTTP client on a fake fetch: a change of power the
// server keeps opens the confirmation over the screen; confirmed, the same action goes again; cancelled, it fails as
// cancelled (not as a save) and is not repeated.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "@lib/http/http";
import { httpSettings } from "@lib/http/httpSettings";
import { answerConfirm, confirmAgain } from "./confirmAgain";
import { frameAlerts } from "./frame/frameAlerts";

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(new Response(JSON.stringify(value), { status }));
};
const asked = (): Promise<void> => vi.waitFor(() => expect(frameAlerts.powerConfirm.value).toBe("ask"));

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  httpSettings.confirmAgain = confirmAgain;
  json({ code: "confirm_needed", message: "Confirm.", permission: "fixed.giveAdmin" }, 403);
});
afterEach(() => {
  httpSettings.confirmAgain = null;
  vi.unstubAllGlobals();
  fakeFetch.mockReset();
});

describe("confirming a change of power", () => {
  it("RF-US-29: asks over the screen; once confirmed the gate goes and the action goes again", async () => {
    json({ removed: true });
    const saving = http.post("/api/admin/removeUser", { email: "usuario2@ejemplo.com" });
    await asked();
    answerConfirm(true);
    expect(await saving).toEqual({ removed: true });
    expect(frameAlerts.powerConfirm.value).toBeNull();
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("RF-US-29: cancelled, the gate goes and the action fails as cancelled, without going again", async () => {
    const saving = http.post("/api/admin/removeUser", { email: "usuario2@ejemplo.com" });
    await asked();
    answerConfirm(false);
    await expect(saving).rejects.toMatchObject({ kind: "cancelled", code: "confirm_needed" });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });
});

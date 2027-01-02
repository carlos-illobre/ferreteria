// RF-US-29 (ADR-0047 §8) from the app's side, with the real HTTP client on a fake fetch: a change of power the
// server keeps opens the confirmation over the screen; confirmed, the same action goes again; cancelled, it fails as
// cancelled (not as a save) and is not repeated.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "@lib/http/http";
import { httpSettings } from "@lib/http/httpSettings";
import { answerConfirm, confirmAgain, confirmStep } from "./confirmAgain";
import { frameAlerts } from "./frame/frameAlerts";

const fakeFetch = vi.fn<typeof fetch>();
const json = (value: unknown, status = 200): void => {
  fakeFetch.mockResolvedValueOnce(new Response(JSON.stringify(value), { status }));
};
const asked = (): Promise<void> => vi.waitFor(() => expect(frameAlerts.isConfirmAsked.value).toBe(true));

beforeEach(() => {
  vi.stubGlobal("fetch", fakeFetch);
  httpSettings.confirmAgain = confirmAgain;
  json({ code: "confirm_needed", message: "Confirm.", permission: "fixed.giveAdmin" }, 403);
});
afterEach(() => {
  answerConfirm(false);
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
    expect(frameAlerts.isConfirmAsked.value).toBe(false);
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("RF-US-29: cancelled, the gate goes and the action fails as cancelled, without going again", async () => {
    const saving = http.post("/api/admin/removeUser", { email: "usuario2@ejemplo.com" });
    await asked();
    answerConfirm(false);
    await expect(saving).rejects.toMatchObject({ kind: "cancelled", code: "confirm_needed" });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });

  it("RF-US-29, RF-CF-33: the confirmation is for the step the server names; for any other change, for none", async () => {
    fakeFetch.mockReset();
    json({ code: "confirm_needed", message: "Confirm.", step: "paso-1" }, 403);
    json({ isDone: true });
    const saving = http.post("/api/backup/recover/confirm", {});
    await asked();
    expect(confirmStep.value).toBe("paso-1");
    // One that joins does not change it.
    const joined = confirmAgain("paso-2");
    expect(confirmStep.value).toBe("paso-1");
    answerConfirm(true);
    expect([await saving, await joined]).toEqual([{ isDone: true }, true]);
    void confirmAgain();
    expect(confirmStep.value).toBeUndefined();
  });

  it.each([true, false])(
    "RF-US-29 (audit UI-8): a second action asked while the gate is open gets the same answer (%s); none is left hanging",
    async (isConfirmed) => {
      const both = [confirmAgain(), confirmAgain()];
      answerConfirm(isConfirmed);
      expect(await Promise.all(both)).toEqual([isConfirmed, isConfirmed]);
    },
  );
});

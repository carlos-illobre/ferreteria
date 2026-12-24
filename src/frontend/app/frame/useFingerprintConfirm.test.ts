// RF-US-29 on the phone (ADR-0047 §8, audit UI-6): the fingerprint only confirms who acts; the change waiting then
// goes again, and «se guardó» is said only by what made it, once the server saved it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { answerConfirm, confirmAgain } from "../confirmAgain";
import { frameAlerts } from "./frameAlerts";
import { useFingerprintConfirm } from "./useFingerprintConfirm";

vi.mock("@features/login/mocks/api", () => ({
  saveFingerprintConfirm: vi.fn(async () => undefined),
  getGoogleConfirm: vi.fn(),
}));

afterEach(() => {
  answerConfirm(false);
  toastList.value = [];
});

describe("confirming with the fingerprint (RF-US-29)", () => {
  it("RF-US-29 (audit UI-6): confirmed, the change goes again and nothing says it saved yet", async () => {
    const asked = confirmAgain([
      { path: "/api/admin/giveRole", body: "{}", key: "key-1", actedAt: "2026-12-16T14:58:00.000Z" },
    ]);
    runHook(useFingerprintConfirm).confirm();
    expect(await asked).toBe(true);
    expect(frameAlerts.powerConfirm.value).toBeNull();
    expect(toastList.value).toEqual([]);
  });
});

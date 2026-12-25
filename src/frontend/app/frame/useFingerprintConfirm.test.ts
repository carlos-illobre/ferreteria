// RF-US-29 on the phone (ADR-0047 §8, audit UI-6): the fingerprint only confirms who acts; the change waiting then
// goes again, and «se guardó» is said only by what made it, once the server saved it. RF-US-33: a phone without a
// fingerprint registers it right there, and one whose Google was too long ago signs in again first.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import * as api from "@features/login/api";
import { fakeStorage, testHook, type TestHook } from "@features/login/testSignIn";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { answerConfirm, confirmAgain } from "../confirmAgain";
import { frameAlerts } from "./frameAlerts";
import { useFingerprintConfirm, type FingerprintConfirm } from "./useFingerprintConfirm";

vi.mock("@features/login/mocks/api", () => ({
  saveFingerprintConfirm: vi.fn(async () => undefined),
  saveFingerprint: vi.fn(async () => undefined),
}));

const failure = (status: number, code: string): HttpError =>
  new HttpError({ kind: "saveFailed", status, code, message: code });
let hook: TestHook<FingerprintConfirm>;
let asked: Promise<boolean>;
const go = async (): Promise<void> => {
  hook.latest().go();
  await vi.advanceTimersByTimeAsync(50);
  expect(hook.latest().isBusy).toBe(false);
};

beforeEach(() => {
  vi.useFakeTimers();
  fakeStorage();
  asked = confirmAgain();
  hook = testHook(useFingerprintConfirm);
});
afterEach(() => {
  hook.unmount();
  answerConfirm(false);
  toastList.value = [];
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("confirming with the fingerprint (RF-US-29)", () => {
  it("RF-US-29 (audit UI-6): confirmed, the change goes again and nothing says it saved yet", async () => {
    hook.latest().go();
    expect(await asked).toBe(true);
    expect(frameAlerts.isConfirmAsked.value).toBe(false);
    expect(toastList.value).toEqual([]);
  });

  it("RF-US-29: refused, it says so and stays; cancelled by the person, it stays and says nothing", async () => {
    vi.mocked(api.saveFingerprintConfirm).mockRejectedValueOnce(
      new DOMException("Cancelled", "NotAllowedError"),
    );
    await go();
    expect([hook.latest().step, toastList.value]).toEqual(["confirm", []]);
    vi.mocked(api.saveFingerprintConfirm).mockRejectedValueOnce(failure(403, "fingerprint_rejected"));
    await go();
    expect([hook.latest().step, lastToast()?.text]).toEqual([
      "confirm",
      "No se pudo confirmar con la huella. Probá de nuevo.",
    ]);
    expect(frameAlerts.isConfirmAsked.value).toBe(true);
  });

  it("RF-US-33: without a fingerprint it registers it there, then confirms with it", async () => {
    vi.mocked(api.saveFingerprintConfirm).mockRejectedValueOnce(failure(409, "no_fingerprint"));
    await go();
    expect(hook.latest().step).toBe("register");
    await go();
    expect([hook.latest().step, vi.mocked(api.saveFingerprint).mock.calls.length]).toEqual(["confirm", 1]);
    hook.latest().go();
    expect(await asked).toBe(true);
  });

  it("RF-US-33: Google too long ago: only signing in again helps, and nothing is confirmed", async () => {
    vi.mocked(api.saveFingerprintConfirm).mockRejectedValueOnce(failure(409, "no_fingerprint"));
    await go();
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(failure(500, "server_failure"));
    await go();
    expect(hook.latest().step).toBe("register");
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(failure(403, "fresh_sign_in_needed"));
    await go();
    expect(hook.latest().step).toBe("google");
    expect(frameAlerts.isConfirmAsked.value).toBe(true);
  });
});

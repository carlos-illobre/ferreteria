// A phone with no fingerprint registered cannot approve the computer's code (RF-US-02; ADR-0031 §4): the notice
// offers «Registrar huella» right there (RF-US-09, CU-01 «la primera vez»), and once saved it says to scan the
// code again. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { useComputerScan } from "./components/useComputerScan";
import { fingerprintMark } from "./fingerprintMark";
import { googleTrip } from "./googleTrip";
import { fakeStorage, testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const noFingerprint = new HttpError({ kind: "saveFailed", status: 409, code: "no_fingerprint", message: "" });
const notice = async (): Promise<NonNullable<(typeof toastList.value)[number]["action"]>> => {
  vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(noFingerprint);
  const hook = testHook(() => useComputerScan(() => undefined));
  hook.latest().read("a-code-read-on-the-computer");
  await vi.advanceTimersByTimeAsync(1500);
  hook.latest().confirm();
  await vi.advanceTimersByTimeAsync(0);
  const toast = toastList.value.at(-1);
  expect(toast).toMatchObject({
    text: "Para hacer entrar a la compu, primero registrá tu huella en este celular.",
    icon: "fingerprint",
    action: { label: "Registrar huella", icon: "fingerprint" },
  });
  return toast?.action as NonNullable<(typeof toastList.value)[number]["action"]>;
};

beforeEach(() => {
  vi.useFakeTimers();
  fakeStorage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("a phone with no fingerprint registered", () => {
  it("RF-US-02, RF-US-09: «Registrar huella» registers it here; then it says to scan the code again", async () => {
    (await notice()).onClick();
    await vi.advanceTimersByTimeAsync(2000);
    expect(api.saveFingerprint).toHaveBeenCalledTimes(1);
    expect(fingerprintMark.isHere()).toBe(true);
    expect(toastList.value.at(-1)).toMatchObject({
      text: "Listo: tu huella quedó registrada. Escaneá el código de nuevo.",
      isOk: true,
    });
    expect(api.saveCodeApproval).toHaveBeenCalledTimes(1);
  });

  it("RF-US-09: a registration that fails says why, and does not say to scan again", async () => {
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(noFingerprint);
    (await notice()).onClick();
    await vi.advanceTimersByTimeAsync(2000);
    expect(toastList.value.at(-1)?.text).toBe("No se pudo registrar la huella. Probá de nuevo.");
    expect(fingerprintMark.isHere()).toBe(false);
  });

  it("RF-US-02, RF-US-09: a phone not unlocked today (Google from an earlier day) is told to enter with Google", async () => {
    const locked = new HttpError({
      kind: "sessionExpired",
      status: 401,
      code: "session_expired",
      message: "",
    });
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(locked);
    (await notice()).onClick();
    await vi.advanceTimersByTimeAsync(2000);
    expect(toastList.value.at(-1)).toMatchObject({
      text: "Para registrar tu huella, entrá de nuevo con Google en este celular.",
      icon: "fingerprint",
      action: { label: "Entrar con Google" },
    });
    // RF-US-33: back from Google, the camera opens again, once.
    toastList.value.at(-1)?.action?.onClick();
    expect(api.getGoogleSignIn).toHaveBeenCalledWith("phone");
    expect([googleTrip.back(), googleTrip.back()]).toEqual(["scan", null]);
    expect(toastList.value.some(({ isOk }) => isOk)).toBe(false);
    expect(fingerprintMark.isHere()).toBe(false);
  });
});

// CU-01 «la primera vez»: registering the phone's fingerprint; when it fails the sheet stays and says why, unless
// the user cancelled it. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { fingerprintMark } from "./fingerprintMark";
import { registerFingerprint } from "./registerFingerprint";
import { fakeStorage } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (status: number, code: string | null = null): HttpError =>
  new HttpError({ kind: status ? "saveFailed" : "offline", status, code, message: String(status) });
const register = async (): Promise<boolean> => {
  const saved = registerFingerprint();
  await vi.advanceTimersByTimeAsync(2000);
  return saved;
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

describe("registering the fingerprint", () => {
  it("CU-01: once saved, this phone is known to have it", async () => {
    expect(await register()).toBe(true);
    expect(fingerprintMark.isHere()).toBe(true);
  });

  it.each([
    [failure(0), "Sin conexión. Probá de nuevo cuando vuelva."],
    [failure(429), "Demasiados intentos. Esperá unos minutos y probá de nuevo."],
    [failure(400), "No se pudo registrar la huella. Probá de nuevo."],
    [failure(401), "No se pudo registrar la huella. Probá de nuevo."],
    [failure(401, "session_expired"), "Para registrar tu huella, entrá de nuevo con Google en este celular."],
    // RF-US-33 (audit S1 SRV-1): Google more than 10 minutes ago is no fresh proof.
    [
      failure(403, "fresh_sign_in_needed"),
      "Para registrar tu huella, entrá de nuevo con Google en este celular.",
    ],
  ])("CU-01: when it fails (%s) it says why and the sheet stays", async (error, text) => {
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(error);
    expect(await register()).toBe(false);
    expect(toastList.value.at(-1)?.text).toBe(text);
    expect(fingerprintMark.isHere()).toBe(false);
  });

  it("CU-01: cancelled by the user, it says nothing", async () => {
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(new DOMException("Cancelled", "NotAllowedError"));
    expect(await register()).toBe(false);
    expect(toastList.value).toEqual([]);
  });
});

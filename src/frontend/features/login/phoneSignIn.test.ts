// The phone's sign-in (CU-01, RF-US-01, RF-US-09): Google, the first time offering the fingerprint, the fingerprint
// of the day and Google again when there is nothing to unlock with. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { usePhoneSignIn } from "./components/usePhoneSignIn";
import { fingerprintMark } from "./fingerprintMark";
import { fakePage, testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (kind: HttpErrorKind, status = 0): HttpError =>
  new HttpError({ kind, status, code: null, message: kind });
const lastToast = (): string | undefined => toastList.value.at(-1)?.text;
const settle = async (): Promise<void> => void (await vi.advanceTimersByTimeAsync(2000));

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("back from Google", () => {
  it("CU-01: the first time on this phone, it offers to register the fingerprint", async () => {
    const hook = testHook(usePhoneSignIn, { google: "in" });
    await settle();
    expect(hook.latest().sheet).toBe("fingerprint");
    expect(hook.route).not.toHaveBeenCalled();
  });

  it("RF-US-07: on a phone that has its fingerprint, it goes in to Vender", async () => {
    fingerprintMark.set("this-phones");
    const hook = testHook(usePhoneSignIn, { google: "in" });
    await settle();
    expect(hook.latest().sheet).toBeNull();
    expect(hook.route).toHaveBeenCalledWith("/sell");
  });

  it("RF-US-14: in the public demo, Google goes straight to Vender, without offering the fingerprint", async () => {
    vi.stubEnv("VITE_PUBLIC_DEMO", "1");
    const hook = testHook(usePhoneSignIn);
    hook.latest().signIn("google");
    await settle();
    expect(hook.latest().sheet).toBeNull();
    expect(hook.route).toHaveBeenCalledWith("/sell");
  });

  it("CU-01 step 2: an account nobody authorized is told so", async () => {
    testHook(usePhoneSignIn, { google: "denied" });
    await settle();
    expect(toastList.value.at(-1)?.text).toMatch(/^Esa cuenta no está autorizada/);
  });

  it.each([
    ["failed", "No se pudo entrar con Google. Probá de nuevo."],
    ["limited", "Demasiados intentos. Esperá unos minutos y probá de nuevo."],
  ])("CU-01: a return that %s is told why", async (google, text) => {
    const hook = testHook(usePhoneSignIn, { google });
    await settle();
    expect(lastToast()).toBe(text);
    expect(hook.route).not.toHaveBeenCalled();
  });

  it.each([{ google: "other" }, {}])("CU-01: with %o it stays on Ingreso, silent", async (query) => {
    const hook = testHook(usePhoneSignIn, query);
    await settle();
    expect(hook.latest().sheet).toBeNull();
    expect(hook.route).not.toHaveBeenCalled();
    expect(toastList.value).toEqual([]);
  });
});

describe("the ways in", () => {
  it("RF-US-01: «Continuar con Google» is busy while Google answers", async () => {
    vi.mocked(api.getGoogleSignIn).mockImplementationOnce(
      () => new Promise((done) => setTimeout(done, 900, "denied")),
    );
    const hook = testHook(usePhoneSignIn);
    hook.latest().signIn("google");
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.latest().busy).toBe("google");
    expect(api.getGoogleSignIn).toHaveBeenCalledWith("phone");
    await settle();
    expect(hook.latest().busy).toBeNull();
    expect(toastList.value.at(-1)?.text).toMatch(/no está autorizada/);
  });

  it("RF-US-09: the fingerprint of the day goes in, and this phone is known to have it", async () => {
    const hook = testHook(usePhoneSignIn);
    hook.latest().signIn("finger");
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.latest().busy).toBe("finger");
    await settle();
    expect(hook.route).toHaveBeenCalledWith("/sell");
    expect(fingerprintMark.isHere()).toBe(true);
  });

  it.each([failure("sessionExpired", 401), failure("saveFailed", 403)])(
    "RF-US-09: with nothing to unlock (%s) it goes on with Google",
    async (error) => {
      vi.mocked(api.saveFingerprintSignIn).mockRejectedValueOnce(error);
      testHook(usePhoneSignIn).latest().signIn("finger");
      await settle();
      expect(api.getGoogleSignIn).toHaveBeenCalledWith("phone");
    },
  );

  it.each([
    [failure("offline"), "Sin conexión. Probá de nuevo cuando vuelva."],
    [failure("saveFailed", 429), "Demasiados intentos. Esperá unos minutos y probá de nuevo."],
    [failure("saveFailed", 500), "No se pudo entrar con la huella. Probá de nuevo."],
    [new TypeError("no WebAuthn"), "No se pudo entrar con la huella. Probá de nuevo."],
  ])("RF-US-09: a fingerprint that fails (%s) says why and waits for another try", async (error, text) => {
    vi.mocked(api.saveFingerprintSignIn).mockRejectedValueOnce(error);
    const hook = testHook(usePhoneSignIn);
    hook.latest().signIn("finger");
    await settle();
    expect(lastToast()).toBe(text);
    expect(hook.latest().busy).toBeNull();
    expect(api.getGoogleSignIn).not.toHaveBeenCalled();
    expect(hook.route).not.toHaveBeenCalled();
  });

  it.each(["NotAllowedError", "AbortError"])(
    "RF-US-09: a fingerprint the user cancelled (%s) says nothing",
    async (name) => {
      vi.mocked(api.saveFingerprintSignIn).mockRejectedValueOnce(new DOMException("Cancelled", name));
      const hook = testHook(usePhoneSignIn);
      hook.latest().signIn("finger");
      await settle();
      expect(toastList.value).toEqual([]);
      expect(hook.route).not.toHaveBeenCalled();
    },
  );

  it("RF-US-02: «Escanear código QR» opens its sheet, and it closes", async () => {
    const hook = testHook(usePhoneSignIn);
    hook.latest().scan();
    await settle();
    expect(hook.latest().sheet).toBe("scan");
    hook.latest().closeSheet();
    await settle();
    expect(hook.latest().sheet).toBeNull();
  });

  it("RF-US-07: once in after the fingerprint sheet, Vender opens after a moment", async () => {
    const hook = testHook(usePhoneSignIn);
    hook.latest().enter(700);
    await vi.advanceTimersByTimeAsync(600);
    expect(hook.route).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(hook.route).toHaveBeenCalledWith("/sell");
  });
});

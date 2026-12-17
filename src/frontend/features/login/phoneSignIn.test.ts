// The phone's sign-in (CU-01, RF-US-01, RF-US-09): Google, the first time offering the fingerprint, the fingerprint
// of the day and Google again when there is nothing to unlock with. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@lib/ui/Toast/toastList";
import * as api from "./api";
import { usePhoneSignIn } from "./components/usePhoneSignIn";
import { fingerprintMark } from "./fingerprintMark";
import { fakeStorage, testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (kind: HttpErrorKind): HttpError =>
  new HttpError({ kind, status: 0, code: null, message: kind });
const settle = async (): Promise<void> => void (await vi.advanceTimersByTimeAsync(2000));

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

describe("back from Google", () => {
  it("CU-01: the first time on this phone, it offers to register the fingerprint", async () => {
    const hook = testHook(usePhoneSignIn, { google: "in" });
    await settle();
    expect(hook.latest().sheet).toBe("fingerprint");
    expect(hook.route).not.toHaveBeenCalled();
  });

  it("RF-US-07: on a phone that has its fingerprint, it goes in to Vender", async () => {
    fingerprintMark.set();
    const hook = testHook(usePhoneSignIn, { google: "in" });
    await settle();
    expect(hook.latest().sheet).toBeNull();
    expect(hook.route).toHaveBeenCalledWith("/sell");
  });

  it("CU-01 step 2: an account nobody authorized is told so", async () => {
    testHook(usePhoneSignIn, { google: "denied" });
    await settle();
    expect(toastList.value.at(-1)?.text).toMatch(/^Esa cuenta no está autorizada/);
  });

  it.each([{ google: "failed" }, { google: "other" }, {}])(
    "CU-01: with %o it stays on Ingreso",
    async (query) => {
      const hook = testHook(usePhoneSignIn, query);
      await settle();
      expect(hook.latest().sheet).toBeNull();
      expect(hook.route).not.toHaveBeenCalled();
      expect(toastList.value).toEqual([]);
    },
  );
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

  it.each<HttpErrorKind>(["sessionExpired", "saveFailed"])(
    "RF-US-09: with nothing to unlock (%s) it goes on with Google",
    async (kind) => {
      vi.mocked(api.saveFingerprintSignIn).mockRejectedValueOnce(failure(kind));
      testHook(usePhoneSignIn).latest().signIn("finger");
      await settle();
      expect(api.getGoogleSignIn).toHaveBeenCalledWith("phone");
    },
  );

  it.each([failure("offline"), new DOMException("Cancelled", "NotAllowedError")])(
    "RF-US-09: cancelled or without connection (%s), it waits for another try",
    async (error) => {
      vi.mocked(api.saveFingerprintSignIn).mockRejectedValueOnce(error);
      const hook = testHook(usePhoneSignIn);
      hook.latest().signIn("finger");
      await settle();
      expect(hook.latest().busy).toBeNull();
      expect(api.getGoogleSignIn).not.toHaveBeenCalled();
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

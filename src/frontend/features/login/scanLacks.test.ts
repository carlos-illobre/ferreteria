// What the phone lacks to let the computer in is done on the way (RF-US-02, RF-US-33): registering the fingerprint, or
// Google first when it has no session or signed in too long ago; then it goes on with the same computer. Against the
// mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { computerLink } from "./computerLink";
import { useComputerScan } from "./components/useComputerScan";
import { fingerprintMark } from "./fingerprintMark";
import { googleTrip } from "./googleTrip";
import { fakePage, testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (status: number, kind: HttpErrorKind = "saveFailed"): HttpError =>
  new HttpError({ kind, status, code: null, message: String(status) });
const CODE = "AbCdEfGhIjKlMnOpQrSt-_";
const closed = vi.fn();
const onIn = vi.fn();

const scanning = (): ReturnType<typeof testHook<ReturnType<typeof useComputerScan>>> => {
  const hook = testHook(() => useComputerScan(null, { onClose: closed, onIn }));
  hook.latest().read(computerLink.of(CODE));
  return hook;
};

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("what the phone lacks, on the way", () => {
  it("RF-US-02, RF-US-33: without a fingerprint it registers it and goes on with the same computer", async () => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(failure(409));
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(1500);
    expect(hook.latest().step).toBe("register");
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(failure(500));
    hook.latest().go();
    await vi.advanceTimersByTimeAsync(10);
    expect(hook.latest().step).toBe("register");
    hook.latest().go();
    await vi.advanceTimersByTimeAsync(3000);
    expect(vi.mocked(api.saveCodeApproval).mock.calls).toEqual([
      [CODE, "enter", null],
      [CODE, "enter", "sample-passkey"],
    ]);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it("RF-US-02, RF-US-33: Google too long ago to register: it signs in again, and comes back to the same code", async () => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(failure(409));
    vi.mocked(api.saveFingerprint).mockRejectedValueOnce(
      new HttpError({ kind: "saveFailed", status: 403, code: "fresh_sign_in_needed", message: "" }),
    );
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(1500);
    hook.latest().go();
    await vi.advanceTimersByTimeAsync(10);
    expect(hook.latest().step).toBe("google");
    hook.latest().go();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.getGoogleSignIn).toHaveBeenCalledWith("phone");
    expect(googleTrip.back()).toEqual({ code: CODE });
  });

  const cancelled = (): Error => new DOMException("Cancelled", "NotAllowedError");
  const read = (isSignedIn: boolean): void => {
    vi.mocked(api.saveCodeRead).mockResolvedValueOnce({
      computer: {
        ...{ browser: "Chrome", system: "Windows", askedAt: "10:00" },
        ...{ isSameNetwork: true, purpose: "enter" },
      },
      isSignedIn,
    });
  };

  it.each([
    [false, "google"],
    [true, "register"],
  ] as const)(
    "RF-US-02: on a phone that never had a fingerprint, the browser finds none (signed in: %s): %s",
    async (isSignedIn, step) => {
      read(isSignedIn);
      vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(cancelled());
      const hook = scanning();
      await vi.advanceTimersByTimeAsync(10);
      expect([hook.latest().step, closed.mock.calls.length]).toEqual([step, 0]);
    },
  );

  it("RF-US-02: on one that has it, cancelled twice it is taken as gone from the phone, and offered again", async () => {
    fingerprintMark.set("this-phones");
    read(false);
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(cancelled()).mockRejectedValueOnce(cancelled());
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(10);
    expect(hook.latest().step).toBe("check");
    hook.latest().go();
    await vi.advanceTimersByTimeAsync(10);
    expect([hook.latest().step, fingerprintMark.isHere()]).toEqual(["google", false]);
  });

  it("RF-US-02, RF-US-33: a passkey the server no longer knows is a fingerprint to register again", async () => {
    fingerprintMark.set("this-phones");
    read(true);
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(
      new HttpError({ kind: "saveFailed", status: 403, code: "fingerprint_rejected", message: "" }),
    );
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(10);
    expect([hook.latest().step, fingerprintMark.isHere()]).toEqual(["register", false]);
  });

  it("RF-US-02: a phone from before its passkey was remembered has one all the same", () => {
    localStorage.setItem("/|login-fingerprint", "here");
    expect([fingerprintMark.isHere(), fingerprintMark.id()]).toEqual([true, null]);
  });
});

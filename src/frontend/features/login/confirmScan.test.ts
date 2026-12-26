// The phone confirms a change of power on a computer (RF-US-29; ADR-0047 §8): it reads the computer's code, says what it
// approves, and the fingerprint approves it as that and nothing else; «No, cancelar» tells the computer; why it was not
// confirmed, in a toast. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { useComputerScan, type ComputerScan } from "./components/useComputerScan";
import { fingerprintMark } from "./fingerprintMark";
import { fakePage, testHook, type TestHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (status: number, kind: HttpErrorKind = "saveFailed"): HttpError =>
  new HttpError({ kind, status, code: null, message: String(status) });
const CODE = "AbCdEfGhIjKlMnOpQrSt-_";
const lastToast = (): string | undefined => toastList.value.at(-1)?.text;
const closed = vi.fn();
const onIn = vi.fn();

const scanning = (): TestHook<ComputerScan> => {
  const hook = testHook(() => useComputerScan(CODE, { onClose: closed, onIn }));
  return hook;
};

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
  fingerprintMark.set("this-phones");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  toastList.value = [];
});

// The phone read a code to confirm who acts on a computer (RF-US-29).
const toConfirm = async (): Promise<TestHook<ComputerScan>> => {
  vi.mocked(api.saveCodeRead).mockResolvedValueOnce({
    computer: {
      ...{ browser: "Chrome", system: "Windows", askedAt: "10:00" },
      ...{ isSameNetwork: true, purpose: "confirm" },
    },
    isSignedIn: true,
  });
  const hook = scanning();
  // Preact runs the effects after the frame.
  await vi.advanceTimersByTimeAsync(100);
  return hook;
};

describe("confirming a change on the computer (RF-US-29)", () => {
  it("RF-US-29: approves it as what it is, and does not say that anything was saved", async () => {
    (await toConfirm()).latest().go();
    await vi.advanceTimersByTimeAsync(1600);
    expect(api.saveCodeApproval).toHaveBeenCalledWith(CODE, "confirm", "this-phones");
    expect(lastToast()).toBe("Listo: confirmaste. El cambio sigue en la compu.");
    expect(onIn).not.toHaveBeenCalled();
  });

  it("RF-US-29, RF-AU-10: «No, cancelar» closes, tells the computer and approves nothing, even if it cannot tell it", async () => {
    vi.mocked(api.saveCodeRefusal).mockRejectedValueOnce(failure(0, "offline"));
    (await toConfirm()).latest().cancel();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.saveCodeRefusal).toHaveBeenCalledWith(CODE);
    expect(lastToast()).toBe("No se confirmó nada en la compu");
    expect([closed.mock.calls.length, vi.mocked(api.saveCodeApproval).mock.calls.length]).toEqual([1, 0]);
  });

  it("RF-US-29: opened by any camera's link, it asks first and never goes on by itself, also after a fingerprint cancelled", async () => {
    const hook = await toConfirm();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(hook.latest().step).toBe("check");
    expect(api.saveCodeApproval).not.toHaveBeenCalled();
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(new DOMException("Cancelled", "NotAllowedError"));
    hook.latest().go();
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.latest().step).toBe("check");
  });

  it("RF-US-02: cancelling a computer that wants to come in only closes", async () => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(new DOMException("Cancelled", "NotAllowedError"));
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(1600);
    hook.latest().cancel();
    expect([closed.mock.calls.length, vi.mocked(api.saveCodeRefusal).mock.calls.length]).toEqual([1, 0]);
    expect(toastList.value).toEqual([]);
  });

  it("RF-US-29: the code of a computer with another account says so", async () => {
    const other = new HttpError({
      ...{ kind: "saveFailed" as const, status: 403, code: "code_of_other_account", message: "" },
    });
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(other);
    (await toConfirm()).latest().go();
    await vi.advanceTimersByTimeAsync(0);
    expect(lastToast()).toBe("Esa compu está con otra cuenta. Se confirma con el celular de esa cuenta.");
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a server failure", failure(500), "No se pudo confirmar el cambio de la compu. Probá de nuevo."],
    ["a code that ran out", failure(410), "Ese código ya no sirve. Escaneá el que muestra la compu ahora."],
  ])("RF-US-29: approving with %s", async (_, error, text) => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(error);
    (await toConfirm()).latest().go();
    await vi.advanceTimersByTimeAsync(0);
    expect(lastToast()).toBe(text);
  });
});

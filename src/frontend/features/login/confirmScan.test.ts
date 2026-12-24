// The phone confirms a change of power on a computer (RF-US-29; ADR-0047 §8): it reads the computer's code, says what it
// approves, and the fingerprint approves it as that and nothing else; «No, cancelar» tells the computer; why it was not
// confirmed, in a toast. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { useComputerScan, type ComputerScan } from "./components/useComputerScan";
import { testHook, type TestHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (status: number, kind: HttpErrorKind = "saveFailed"): HttpError =>
  new HttpError({ kind, status, code: null, message: String(status) });
const lastToast = (): string | undefined => toastList.value.at(-1)?.text;
const closed = vi.fn();

const scanning = (): TestHook<ComputerScan> => {
  const hook = testHook(() => useComputerScan(closed));
  hook.latest().read("a-code-read-on-the-computer");
  return hook;
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
});

// The phone read a code to confirm who acts on a computer (RF-US-29).
const toConfirm = async (): Promise<TestHook<ComputerScan>> => {
  vi.mocked(api.saveCodeRead).mockResolvedValueOnce({
    ...{ browser: "Chrome", system: "Windows", askedAt: "10:00", isSameNetwork: true },
    purpose: "confirm",
  });
  const hook = scanning();
  await vi.advanceTimersByTimeAsync(0);
  return hook;
};

describe("confirming a change on the computer (RF-US-29)", () => {
  it("RF-US-29: approves it as what it is, and does not say that anything was saved", async () => {
    (await toConfirm()).latest().confirm();
    await vi.advanceTimersByTimeAsync(1600);
    expect(api.saveCodeApproval).toHaveBeenCalledWith("a-code-read-on-the-computer", "confirm");
    expect(lastToast()).toBe("Listo: confirmaste. El cambio sigue en la compu.");
  });

  it("RF-US-29, RF-AU-10: «No, cancelar» closes, tells the computer and approves nothing, even if it cannot tell it", async () => {
    vi.mocked(api.saveCodeRefusal).mockRejectedValueOnce(failure(0, "offline"));
    (await toConfirm()).latest().cancel();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.saveCodeRefusal).toHaveBeenCalledWith("a-code-read-on-the-computer");
    expect(lastToast()).toBe("No se confirmó nada en la compu");
    expect([closed.mock.calls.length, vi.mocked(api.saveCodeApproval).mock.calls.length]).toEqual([1, 0]);
  });

  it("RF-US-02: cancelling a computer that wants to come in only closes", async () => {
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(1500);
    hook.latest().cancel();
    expect([closed.mock.calls.length, vi.mocked(api.saveCodeRefusal).mock.calls.length]).toEqual([1, 0]);
    expect(toastList.value).toEqual([]);
  });

  it("RF-US-29: the code of a computer with another account says so", async () => {
    const other = new HttpError({
      ...{ kind: "saveFailed" as const, status: 403, code: "code_of_other_account", message: "" },
    });
    vi.mocked(api.saveCodeRead).mockRejectedValueOnce(other);
    scanning();
    await vi.advanceTimersByTimeAsync(0);
    expect(lastToast()).toBe("Esa compu está con otra cuenta. Se confirma con el celular de esa cuenta.");
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a fingerprint refused", failure(403), "No se pudo confirmar con la huella. Probá de nuevo."],
    ["a server failure", failure(500), "No se pudo confirmar el cambio de la compu. Probá de nuevo."],
    ["a code that ran out", failure(410), "Ese código ya no sirve. Escaneá el que muestra la compu ahora."],
    [
      "no fingerprint registered",
      failure(409),
      "Para confirmar el cambio, primero registrá tu huella en este celular.",
    ],
  ])("RF-US-29: approving with %s", async (_, error, text) => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(error);
    (await toConfirm()).latest().confirm();
    await vi.advanceTimersByTimeAsync(0);
    expect(lastToast()).toBe(text);
  });
});

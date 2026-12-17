// The phone lets the computer in (RF-US-02; ADR-0031 §4 steps 2–3): it reads the computer's code, the fingerprint
// approves it, and the sheet closes; why the computer did not go in, in a toast. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@lib/ui/Toast/toastList";
import * as api from "./api";
import { useComputerScan } from "./components/useComputerScan";
import { testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (status: number, kind: HttpErrorKind = "saveFailed"): HttpError =>
  new HttpError({ kind, status, code: null, message: String(status) });
const lastToast = (): string | undefined => toastList.value.at(-1)?.text;
const closed = vi.fn();

const scanning = (): ReturnType<typeof testHook<ReturnType<typeof useComputerScan>>> => {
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

describe("letting the computer in", () => {
  it("RF-US-02: the code is read, then the fingerprint approves it and the computer goes in", async () => {
    const hook = scanning();
    expect(api.saveCodeRead).toHaveBeenCalledWith("a-code-read-on-the-computer");
    await vi.advanceTimersByTimeAsync(1500);
    expect(hook.latest().isRead).toBe(true);
    expect(closed).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1600);
    expect(api.saveCodeApproval).toHaveBeenCalledWith("a-code-read-on-the-computer");
    expect(lastToast()).toBe("Listo: la compu ya entró");
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it("RF-US-02: closed before the code was read, nothing more happens", async () => {
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(100);
    hook.unmount();
    await vi.advanceTimersByTimeAsync(3200);
    expect(api.saveCodeApproval).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
  });

  it("RF-US-09: a fingerprint the user cancelled says nothing; the sheet closes", async () => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(new DOMException("Cancelled", "NotAllowedError"));
    scanning();
    await vi.advanceTimersByTimeAsync(1600);
    expect(toastList.value).toEqual([]);
    expect(closed).toHaveBeenCalledTimes(1);
  });
});

describe("why the computer did not go in", () => {
  it.each([
    [
      "a code that no longer serves",
      failure(410),
      "Ese código ya no sirve. Escaneá el que muestra la compu ahora.",
    ],
    [
      "what is no computer's code",
      failure(400),
      "Ese código ya no sirve. Escaneá el que muestra la compu ahora.",
    ],
    [
      "a phone without session",
      failure(401, "sessionExpired"),
      "Primero entrá en este celular con Google y tu huella.",
    ],
    ["too many attempts", failure(429), "Demasiados intentos. Esperá unos minutos y probá de nuevo."],
    ["no connection", failure(0, "offline"), "Sin conexión. Probá de nuevo cuando vuelva."],
    ["a server failure", failure(500), "No se pudo hacer entrar a la compu. Probá de nuevo."],
  ])("RF-US-02: reading %s", async (_, error, text) => {
    vi.mocked(api.saveCodeRead).mockRejectedValueOnce(error);
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(0);
    expect(lastToast()).toBe(text);
    expect(hook.latest().isRead).toBe(false);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a fingerprint refused", failure(403), "No se pudo entrar con la huella. Probá de nuevo."],
    [
      "a phone without a registered fingerprint",
      failure(409),
      "Este celular todavía no tiene tu huella. Registrala y después escaneá el código de nuevo.",
    ],
    [
      "a phone with nothing to unlock",
      failure(401, "sessionExpired"),
      "Primero entrá en este celular con Google y tu huella.",
    ],
    [
      "a fingerprint that failed in the browser",
      new Error("InvalidStateError"),
      "No se pudo hacer entrar a la compu. Probá de nuevo.",
    ],
  ])("RF-US-09: approving with %s", async (_, error, text) => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(error);
    scanning();
    await vi.advanceTimersByTimeAsync(1500);
    expect(lastToast()).toBe(text);
    expect(closed).toHaveBeenCalledTimes(1);
  });
});

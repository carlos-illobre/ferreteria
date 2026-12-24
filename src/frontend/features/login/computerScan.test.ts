// The phone lets the computer in (RF-US-02; ADR-0031 §4 steps 2–3): it reads the computer's code, or gets it from the link
// another camera opened, and the fingerprint is asked at once over which computer wants in; why the computer did not go in, in a toast. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, type HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { computerLink } from "./computerLink";
import { useComputerScan } from "./components/useComputerScan";
import { testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const failure = (status: number, kind: HttpErrorKind = "saveFailed"): HttpError =>
  new HttpError({ kind, status, code: null, message: String(status) });
const CODE = "AbCdEfGhIjKlMnOpQrSt-_";
const lastToast = (): string | undefined => toastList.value.at(-1)?.text;
const closed = vi.fn();

const scanning = (): ReturnType<typeof testHook<ReturnType<typeof useComputerScan>>> => {
  const hook = testHook(() => useComputerScan(null, closed));
  hook.latest().read(computerLink.of(CODE));
  return hook;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("location", new URL("https://ferrebress.ejemplo.com/"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("letting the computer in", () => {
  it("RF-US-02: one scan, one fingerprint: the code is read, the fingerprint asked over the computer that wants in, and it goes in", async () => {
    const hook = scanning();
    expect(api.saveCodeRead).toHaveBeenCalledWith(CODE);
    await vi.advanceTimersByTimeAsync(1500);
    expect(hook.latest()).toMatchObject({
      step: "fingerprint",
      computer: { browser: "Chrome", system: "Windows", askedAt: "10:00", isSameNetwork: true },
    });
    expect(closed).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1600);
    expect(api.saveCodeApproval).toHaveBeenCalledWith(CODE, "enter");
    expect(lastToast()).toBe("Listo: la compu ya entró");
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it("RF-US-02: opened by another camera's link, the code needs no camera here", async () => {
    testHook(() => useComputerScan(CODE, closed));
    await vi.advanceTimersByTimeAsync(3500);
    expect(api.saveCodeApproval).toHaveBeenCalledWith(CODE, "enter");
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

  it("RF-US-09: a fingerprint cancelled, or that the browser wants from a tap, waits for the button and says nothing", async () => {
    vi.mocked(api.saveCodeApproval).mockRejectedValueOnce(new DOMException("Cancelled", "NotAllowedError"));
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(1500);
    expect([hook.latest().step, toastList.value, closed.mock.calls.length]).toEqual(["check", [], 0]);
    hook.latest().go();
    await vi.advanceTimersByTimeAsync(1600);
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
    ["too many attempts", failure(429), "Demasiados intentos. Esperá unos minutos y probá de nuevo."],
    ["no connection", failure(0, "offline"), "Sin conexión. Probá de nuevo cuando vuelva."],
    ["a server failure", failure(500), "No se pudo hacer entrar a la compu. Probá de nuevo."],
  ])("RF-US-02: reading %s", async (_, error, text) => {
    vi.mocked(api.saveCodeRead).mockRejectedValueOnce(error);
    const hook = scanning();
    await vi.advanceTimersByTimeAsync(0);
    expect(lastToast()).toBe(text);
    expect(hook.latest().step).toBe("aim");
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it.each(["https://otro-sitio.ejemplo.com/#qr=AbCdEfGhIjKlMnOpQrSt-_", "7791234567890"])(
    "RF-US-02, ADR-0031 §4: %s is no code of this site: the server is not even asked",
    async (text) => {
      const hook = testHook(() => useComputerScan(null, closed));
      hook.latest().read(text);
      await vi.advanceTimersByTimeAsync(2000);
      expect(api.saveCodeRead).not.toHaveBeenCalled();
      expect(lastToast()).toBe("Ese código ya no sirve. Escaneá el que muestra la compu ahora.");
    },
  );

  it.each([
    ["a fingerprint refused", failure(403), "No se pudo entrar con la huella. Probá de nuevo."],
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

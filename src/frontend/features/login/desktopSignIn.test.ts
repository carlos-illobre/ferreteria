// The computer's sign-in (CU-01 «Alternativa», RF-US-01, RF-US-02): Google, back from it in or with the red notice,
// and the phone reading the code. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toastList } from "@lib/ui/Toast/toastList";
import * as api from "./api";
import { useDesktopSignIn } from "./components/useDesktopSignIn";
import { testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const settle = async (): Promise<void> => void (await vi.advanceTimersByTimeAsync(3000));
const later = <T>(value: T): Promise<T> => new Promise((done) => setTimeout(done, 900, value));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
});

describe("back from Google", () => {
  it("RF-US-07: an authorized account goes in to Vender", async () => {
    const hook = testHook(useDesktopSignIn, { google: "in" });
    await settle();
    expect(hook.route).toHaveBeenCalledWith("/sell");
  });

  it("CU-01 step 2: an account nobody authorized gets the red notice", async () => {
    const hook = testHook(useDesktopSignIn, { google: "denied" });
    await settle();
    expect(hook.latest().denials).toBe(1);
    expect(hook.route).not.toHaveBeenCalled();
  });

  it.each([
    ["failed", "No se pudo entrar con Google. Probá de nuevo."],
    ["limited", "Demasiados intentos. Esperá unos minutos y probá de nuevo."],
  ])("CU-01: a return that %s is told why", async (google, text) => {
    const hook = testHook(useDesktopSignIn, { google });
    await settle();
    expect(toastList.value.at(-1)?.text).toBe(text);
    expect(hook.latest().denials).toBe(0);
  });
});

describe("the ways in", () => {
  it("RF-US-01: «Continuar con Google» is busy while Google answers, then goes in", async () => {
    vi.mocked(api.getGoogleSignIn).mockImplementationOnce(() => later("in"));
    const hook = testHook(useDesktopSignIn);
    hook.latest().google();
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.latest().isGoogleBusy).toBe(true);
    expect(api.getGoogleSignIn).toHaveBeenCalledWith("computer");
    await settle();
    expect(hook.latest().isGoogleBusy).toBe(false);
    expect(hook.route).toHaveBeenCalledWith("/sell");
  });

  it("CU-01 step 2: each denied account replays the red notice", async () => {
    vi.mocked(api.getGoogleSignIn).mockResolvedValue("denied");
    const hook = testHook(useDesktopSignIn, { google: "denied" });
    await settle();
    hook.latest().google();
    await settle();
    expect(hook.latest().denials).toBe(2);
  });

  it("RF-US-02: once the phone read the code it waits for the fingerprint, then goes in", async () => {
    const hook = testHook(useDesktopSignIn);
    hook.latest().readCode();
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.latest().isRead).toBe(true);
    hook.latest().readCode();
    await settle();
    expect(api.getPhoneScan).toHaveBeenCalledTimes(1);
    expect(toastList.value.at(-1)?.text).toBe("Listo: entraste con la huella del celular");
    expect(hook.route).toHaveBeenCalledWith("/sell");
  });

  it("RF-US-02: a phone of an account nobody authorized gets the red notice", async () => {
    vi.mocked(api.getPhoneScan).mockResolvedValueOnce("denied");
    const hook = testHook(useDesktopSignIn);
    hook.latest().readCode();
    await settle();
    expect(hook.latest()).toMatchObject({ isRead: false, denials: 1 });
  });
});

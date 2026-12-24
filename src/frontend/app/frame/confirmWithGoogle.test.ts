// RF-US-29 (ADR-0047 §8): going to Google to confirm who acts; when it cannot start, the person is told why with the
// sign-in's notice and the button is free again (never busy for ever).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "@features/login/mocks/api";
import { confirmWithGoogle } from "./confirmWithGoogle";

vi.mock("@features/login/mocks/api", () => ({ getGoogleConfirm: vi.fn(async () => undefined) }));

beforeEach(() => vi.stubGlobal("location", { pathname: "/admin" }));
afterEach(() => {
  toastList.value = [];
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("confirming with Google (RF-US-29)", () => {
  it("RF-US-29: on its way to Google from the screen that asked, nothing said", async () => {
    expect(await confirmWithGoogle()).toBe(true);
    expect(api.getGoogleConfirm).toHaveBeenCalledWith("/admin");
    expect(lastToast()).toBeUndefined();
  });

  it.each([
    [httpFailure("offline"), "Sin conexión. Probá de nuevo cuando vuelva."],
    [httpFailure("saveFailed"), "No se pudo entrar con Google. Probá de nuevo."],
    [new Error("blocked"), "No se pudo entrar con Google. Probá de nuevo."],
  ])("RF-GE-02: when it cannot start (%s) it says why and frees the button", async (error, text) => {
    vi.mocked(api.getGoogleConfirm).mockRejectedValueOnce(error);
    expect(await confirmWithGoogle()).toBe(false);
    expect(lastToast()?.text).toBe(text);
  });

  it("RF-GE-02: too many attempts says to wait", async () => {
    const limited = Object.assign(httpFailure("saveFailed"), { status: 429 });
    vi.mocked(api.getGoogleConfirm).mockRejectedValueOnce(limited);
    expect(await confirmWithGoogle()).toBe(false);
    expect(lastToast()?.text).toBe("Demasiados intentos. Esperá unos minutos y probá de nuevo.");
  });
});

// RF-US-10 (S1 UI-2): a request that met an expired session goes again once the same person is in; if another
// account came in over the screen, it is dropped as «cancelled»: nothing of the one before is done in its name.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import type { HttpError } from "@lib/http/HttpError";
import { frameAlerts } from "./frame/frameAlerts";
import { signInAgain } from "./signInAgain";

const signedIn = vi.hoisted(() => ({ email: "usuario1@ejemplo.com" }));
vi.mock("./session", () => ({ session: { user: signedIn } }));
vi.mock("./findScreen", () => ({ findScreen: () => ({ id: "settings" }) }));

const signsIn = async (email: string): Promise<void> => {
  await vi.waitFor(() => expect(frameAlerts.isSessionExpired.value).toBe(true));
  signedIn.email = email;
  frameAlerts.isSessionExpired.value = false;
};

beforeEach(() => vi.stubGlobal("location", { pathname: "/settings" }));
afterEach(() => {
  vi.unstubAllGlobals();
  signedIn.email = "usuario1@ejemplo.com";
});

describe("signInAgain", () => {
  it("O-1: the session the server refused does not open again without internet; what waits to be sent stays", async () => {
    const forget = vi.spyOn(offlineDevice, "forget").mockResolvedValue();
    const again = signInAgain("/api/settings/preferences");
    await vi.waitFor(() => expect(frameAlerts.isSessionExpired.value).toBe(true));
    expect(forget).toHaveBeenCalledOnce();
    await signsIn("usuario1@ejemplo.com");
    await again;
    expect(await signInAgain("/api/login/qr/new")).toBe(false);
    expect(forget).toHaveBeenCalledOnce();
  });

  it("RF-US-10: the same person signs in again over the screen and what failed goes again", async () => {
    const again = signInAgain("/api/settings/preferences");
    await signsIn("usuario1@ejemplo.com");
    expect(await again).toBe(true);
  });

  it("S1 UI-2: another account signs in over the screen and what waited is dropped, as «cancelled»", async () => {
    const again = signInAgain("/api/settings/preferences");
    await signsIn("usuario2@ejemplo.com");
    const error = (await again.catch((failure: unknown) => failure)) as HttpError;
    expect(error.kind).toBe("cancelled");
  });

  it("RF-US-10: the sign-in's own requests are not asked again", async () => {
    expect(await signInAgain("/api/login/qr/new")).toBe(false);
  });
});

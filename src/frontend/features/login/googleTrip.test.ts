// RF-US-33 RF-US-29: a fingerprint needed Google again in the middle of confirming a change: back from it, the phone goes
// on where it was, once, never anywhere outside the app. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import * as api from "./api";
import { usePhoneSignIn } from "./components/usePhoneSignIn";
import { googleTrip } from "./googleTrip";
import { fakePage, testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const CODE = "AbCdEfGhIjKlMnOpQrSt-_";
const settle = (): Promise<unknown> => vi.advanceTimersByTimeAsync(2000);

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("going to Google and back", () => {
  it("RF-US-33: back from the Google a fingerprint needed, it goes on where it was, once: that screen, or that computer", async () => {
    const hook = testHook(usePhoneSignIn);
    googleTrip.start({ path: "/admin" });
    expect(api.getGoogleSignIn).toHaveBeenCalledWith("phone");
    hook.latest().enter(0);
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.route).toHaveBeenLastCalledWith("/admin");
    googleTrip.start({ code: CODE });
    hook.latest().enter(700);
    await settle();
    expect(hook.latest()).toMatchObject({ sheet: "scan", code: CODE });
    hook.latest().enter(0);
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.route.mock.calls).toEqual([["/admin"], ["/sell"]]);
  });

  it.each(["{", '{"path":"https://otro-sitio.ejemplo.com/"}', '"scan"'])(
    "RNF-29: %s in its place is nowhere to go back to",
    (kept) => {
      sessionValue.write("login-google-back", kept);
      expect(googleTrip.back()).toBeNull();
    },
  );
});

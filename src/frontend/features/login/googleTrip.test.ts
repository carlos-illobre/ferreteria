// RF-US-33 RF-US-29: a fingerprint needed Google again in the middle of confirming a change: back from it, the phone goes
// on where it was, once, never anywhere outside the app. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "./api";
import { usePhoneSignIn } from "./components/usePhoneSignIn";
import { googleTrip } from "./googleTrip";
import { fakeStorage, testHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const settle = (): Promise<unknown> => vi.advanceTimersByTimeAsync(2000);

beforeEach(() => {
  vi.useFakeTimers();
  fakeStorage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("going to Google and back", () => {
  it("RF-US-33: back from the Google a fingerprint needed, it goes on where it was, once: that screen, or the camera", async () => {
    const hook = testHook(usePhoneSignIn);
    googleTrip.start({ path: "/admin" });
    expect(api.getGoogleSignIn).toHaveBeenCalledWith("phone");
    hook.latest().enter(0);
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.route).toHaveBeenLastCalledWith("/admin");
    googleTrip.start("scan");
    hook.latest().enter(700);
    await settle();
    expect(hook.latest().sheet).toBe("scan");
    hook.latest().enter(0);
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.route.mock.calls).toEqual([["/admin"], ["/sell"]]);
  });
});

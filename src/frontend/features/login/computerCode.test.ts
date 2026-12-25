// The computer's code (RF-US-02; ADR-0031 §4, ADR-0030 §4; lineamientos «Ingreso en la computadora» [OK]): it changes
// every computerCodeSeconds (securityLimits, the server's same number) with a fade, stops while the phone puts the fingerprint, and the computer goes in once approved.
// Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CodeStep } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import * as api from "./api";
import type { ComputerCode } from "./components/useComputerCode";
import { useSignInCode } from "./components/useSignInCode";
import { fakePage, testHook, type TestHook } from "./testSignIn";

vi.mock("./mocks/api", { spy: true });

const { computerCodeSeconds: lasts } = securityLimits;

const never = (): Promise<never> => new Promise(() => undefined);
// The signal the computer's channel got on its nth wait.
const signalOf = (call: number): AbortSignal =>
  vi.mocked(api.waitComputerCode).mock.calls[call]?.[2] as AbortSignal;
// Each wait of the computer's channel, answered by the test.
const heldWaits = (): ((step: CodeStep) => void)[] => {
  const answers: ((step: CodeStep) => void)[] = [];
  vi.mocked(api.waitComputerCode).mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
  return answers;
};
const signedIn = vi.fn();
const showing = async (): Promise<TestHook<ComputerCode>> => {
  const hook = testHook(() => useSignInCode(signedIn));
  // Preact runs the effects after the frame.
  await vi.advanceTimersByTimeAsync(100);
  return hook;
};

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.mocked(api.waitComputerCode).mockReset();
  vi.clearAllMocks();
});

describe("the code and its countdown", () => {
  it("lineamientos [OK], RF-CF-17: starts at 0:44, renews at 0 with a fade and starts again at computerCodeSeconds", async () => {
    const hook = await showing();
    expect(hook.latest()).toMatchObject({
      left: 44,
      isRenewing: false,
      isRead: false,
    });
    const { modules: first } = hook.latest();
    expect(first).not.toBe("");
    await vi.advanceTimersByTimeAsync(44_000);
    expect(hook.latest()).toMatchObject({ left: lasts, share: 1, isRenewing: true });
    await vi.advanceTimersByTimeAsync(300);
    expect(hook.latest().isRenewing).toBe(false);
    expect(hook.latest().modules).not.toBe(first);
    expect(api.saveComputerCode).toHaveBeenCalledTimes(2);
    hook.unmount();
  });

  it("lineamientos [OK]: while the new code is coming the countdown waits", async () => {
    const hook = await showing();
    const slow = { modules: "M9 9h1v1h-1z", secret: "slow", seconds: lasts };
    vi.mocked(api.saveComputerCode).mockImplementationOnce(
      () => new Promise((done) => setTimeout(done, 3000, slow)),
    );
    await vi.advanceTimersByTimeAsync(hook.latest().left * 1000);
    await vi.advanceTimersByTimeAsync(2000);
    expect(hook.latest()).toMatchObject({ left: lasts, isRenewing: true });
    await vi.advanceTimersByTimeAsync(1000);
    expect(hook.latest()).toMatchObject({ isRenewing: false, modules: slow.modules });
    expect(hook.latest().left).toBeGreaterThanOrEqual(lasts - 1);
    hook.unmount();
  });

  it("RF-GE-03: without an answer for a new code it asks again after 5 seconds", async () => {
    vi.mocked(api.saveComputerCode).mockRejectedValueOnce(new Error("offline"));
    const hook = await showing();
    expect(hook.latest()).toMatchObject({ left: 5, modules: "" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveComputerCode).toHaveBeenCalledTimes(2);
    expect(hook.latest().modules).not.toBe("");
    hook.unmount();
  });
});

describe("the phone and the fingerprint", () => {
  it("RF-US-02: once the phone read the code the countdown stops; approved, the computer goes in", async () => {
    const hook = await showing();
    const { left } = hook.latest();
    hook.latest().onSimulatedRead?.();
    await vi.advanceTimersByTimeAsync(1000);
    expect(hook.latest()).toMatchObject({ isRead: true, left });
    expect(signedIn).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(api.saveComputerSignIn).toHaveBeenCalledWith("sample");
    expect(signedIn).toHaveBeenCalledTimes(1);
    hook.unmount();
  });

  it("RF-US-02: a computer that missed the read goes in all the same once approved", async () => {
    vi.mocked(api.waitComputerCode).mockResolvedValueOnce("approved");
    const hook = await showing();
    expect(signedIn).toHaveBeenCalledTimes(1);
    hook.unmount();
  });

  it("RF-US-02, RF-CF-17: read but not approved within computerCodeSeconds, the code changes and waits for a new read", async () => {
    vi.mocked(api.waitComputerCode).mockImplementation(async (_, after) =>
      after === "new" ? "read" : never(),
    );
    const hook = await showing();
    expect(hook.latest().isRead).toBe(true);
    vi.mocked(api.waitComputerCode).mockImplementation(never);
    await vi.advanceTimersByTimeAsync((lasts - 1) * 1000);
    expect(hook.latest().isRead).toBe(true);
    // The next tick of the countdown after computerCodeSeconds.
    await vi.advanceTimersByTimeAsync(1300 + 1000);
    expect(hook.latest()).toMatchObject({ isRead: false, left: lasts });
    expect(api.saveComputerCode).toHaveBeenCalledTimes(2);
    hook.unmount();
  });

  it("RF-US-02: if the computer cannot go in with the approved code, it shows a new one", async () => {
    vi.mocked(api.waitComputerCode).mockResolvedValueOnce("approved");
    vi.mocked(api.saveComputerSignIn).mockRejectedValueOnce(new Error("expired"));
    const hook = await showing();
    await vi.advanceTimersByTimeAsync(300);
    expect(signedIn).not.toHaveBeenCalled();
    expect(api.saveComputerCode).toHaveBeenCalledTimes(2);
    hook.unmount();
  });

  it("ADR-0030 §4: a code that expired or changed stops being followed", async () => {
    const answers = heldWaits();
    const hook = await showing();
    answers[0]?.("expired");
    await vi.advanceTimersByTimeAsync(61_000);
    // The first code's channel was dropped: its late answers do nothing.
    expect(signalOf(1).aborted).toBe(false);
    hook.unmount();
    await vi.advanceTimersByTimeAsync(100);
    expect(signalOf(1).aborted).toBe(true);
    answers[1]?.("read");
    await vi.advanceTimersByTimeAsync(0);
    expect(hook.latest().isRead).toBe(false);
    expect(signedIn).not.toHaveBeenCalled();
  });

  it("ADR-0030 §4: an approval that arrives after the code changed lets nobody in", async () => {
    const answers = heldWaits();
    const hook = await showing();
    hook.unmount();
    await vi.advanceTimersByTimeAsync(100);
    answers[0]?.("approved");
    await vi.advanceTimersByTimeAsync(0);
    expect(api.saveComputerSignIn).not.toHaveBeenCalled();
  });

  it("ADR-0030 §4: a channel that fails waits for the next code", async () => {
    vi.mocked(api.waitComputerCode).mockRejectedValueOnce(new Error("offline"));
    const hook = await showing();
    expect(hook.latest().isRead).toBe(false);
    hook.unmount();
  });
});

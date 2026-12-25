// RF-US-29 on the computer (ADR-0047 §8): the code the phone reads to confirm who acts. Approved, the change waiting
// goes on after saying so for a moment; refused, read with another account or not approved in time, it ends and says
// why, and another code is asked by hand. Against the mocks, no page.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CodeStep } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import * as api from "@features/login/api";
import { fakePage, testHook, type TestHook } from "@features/login/testSignIn";
import { answerConfirm, confirmAgain } from "../confirmAgain";
import { useConfirmCode, type ConfirmCodeShown } from "./useConfirmCode";

vi.mock("@features/login/mocks/api", { spy: true });

const { computerCodeSeconds: lasts } = securityLimits;
let hook: TestHook<ConfirmCodeShown>;
const answer = vi.fn<(isConfirmed: boolean) => void>();

// What the computer hears of its code, one wait after the other; then nothing more.
const hears = (...steps: CodeStep[]): void => {
  vi.mocked(api.waitComputerCode).mockImplementation(
    () => new Promise((resolve) => steps.length && resolve(steps.shift() as CodeStep)),
  );
};
const show = async (): Promise<void> => {
  void confirmAgain().then(answer);
  hook = testHook(useConfirmCode);
  await vi.advanceTimersByTimeAsync(100);
};

beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
});
afterEach(() => {
  hook.unmount();
  answerConfirm(false);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.mocked(api.waitComputerCode).mockReset();
  vi.clearAllMocks();
});

describe("the computer's code to confirm", () => {
  it("RF-US-29: read and approved, it says so and the change goes on; it never signs in", async () => {
    hears("read", "approved");
    await show();
    expect(hook.latest()).toMatchObject({ isApproved: true, hasFingerprint: true, end: null });
    expect(answer).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(answer).toHaveBeenCalledWith(true);
    expect(api.saveComputerSignIn).not.toHaveBeenCalled();
    expect(api.saveComputerCode).not.toHaveBeenCalled();
  });

  it.each([
    ["refused on the phone", ["read", "refused"], "refused"],
    ["read by a phone with another account", ["otherAccount"], "otherAccount"],
  ] as const)("RF-US-29: %s, it ends, says why and confirms nothing", async (_, steps, end) => {
    hears(...steps);
    await show();
    expect(hook.latest().end).toBe(end);
    await vi.advanceTimersByTimeAsync(3 * lasts * 1000);
    expect([answer.mock.calls.length, vi.mocked(api.saveConfirmCode).mock.calls.length]).toEqual([0, 1]);
    hook.latest().renew();
    await vi.advanceTimersByTimeAsync(400);
    expect(hook.latest()).toMatchObject({ end: null, isRead: false });
    expect(api.saveConfirmCode).toHaveBeenCalledTimes(2);
  });

  it("RF-US-29, RF-CF-17: read and not approved in computerCodeSeconds, it ends as expired", async () => {
    hears("read");
    await show();
    await vi.advanceTimersByTimeAsync((lasts - 2) * 1000);
    expect(hook.latest()).toMatchObject({ end: null, isRead: true });
    await vi.advanceTimersByTimeAsync(3000);
    expect(hook.latest().end).toBe("expired");
    expect(answer).not.toHaveBeenCalled();
  });

  it("RF-US-29, RF-US-33: unread, it changes by itself, and tells when there is a fingerprint at last", async () => {
    hears();
    const sample = { modules: "M9 9h1v1h-1z", size: 29, secret: "s", seconds: lasts };
    vi.mocked(api.saveConfirmCode).mockResolvedValueOnce({ ...sample, hasFingerprint: false });
    await show();
    expect(hook.latest().hasFingerprint).toBe(false);
    await vi.advanceTimersByTimeAsync((lasts + 1) * 1000);
    expect(hook.latest()).toMatchObject({ hasFingerprint: true, end: null });
  });
});

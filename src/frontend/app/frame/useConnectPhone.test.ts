// RF-US-06 RF-US-02: connecting a phone from the computer's «Escanear» with a code of its own purpose. Against the mocks, no page.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CodeStep } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import * as api from "@features/login/api";
import { fakePage, testHook, type TestHook } from "@features/login/testSignIn";
import { useConnectPhone, type ConnectCode } from "./useConnectPhone";

vi.mock("@features/login/mocks/api", { spy: true });

const { computerCodeSeconds: lasts } = securityLimits;
let hook: TestHook<ConnectCode>;
let isLinked = false;
const onLinked = vi.fn();
let tell: (step: CodeStep) => void = () => undefined;
const hear = async (step: CodeStep): Promise<void> => {
  tell(step);
  await vi.advanceTimersByTimeAsync(1100);
};

beforeEach(async () => {
  vi.useFakeTimers();
  fakePage();
  isLinked = false;
  vi.mocked(api.waitComputerCode).mockImplementation(() => new Promise((resolve) => (tell = resolve)));
  hook = testHook(() => useConnectPhone({ isLinked, onLinked }));
  await vi.advanceTimersByTimeAsync(100);
});
afterEach(() => {
  hook.unmount();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.mocked(api.waitComputerCode).mockReset();
  vi.clearAllMocks();
});

it("RF-US-06: the phone goes in with the code; it scans once the fingerprint is put, and the computer keeps its session", async () => {
  await hear("read");
  // Its channel opens while it still puts the fingerprint.
  isLinked = true;
  await vi.advanceTimersByTimeAsync(1100);
  expect(onLinked).not.toHaveBeenCalled();
  await hear("approved");
  expect(hook.latest().isApproved).toBe(true);
  expect(onLinked).toHaveBeenCalledTimes(1);
  expect(api.saveComputerSignIn).not.toHaveBeenCalled();
  expect(api.saveComputerCode).not.toHaveBeenCalled();
});

it("RF-US-06: a phone that opens Ferrebress by itself connects without the code", async () => {
  isLinked = true;
  await vi.advanceTimersByTimeAsync(1100);
  expect(onLinked).toHaveBeenCalledTimes(1);
});

it("RF-US-06: approved by a phone with another account, nothing connects and another code comes", async () => {
  await hear("read");
  await hear("approved");
  expect([hook.latest().isApproved, onLinked.mock.calls.length]).toEqual([true, 0]);
  await vi.advanceTimersByTimeAsync((lasts + 2) * 1000);
  expect(hook.latest()).toMatchObject({ isApproved: false, isRead: false });
  expect(api.saveConnectCode).toHaveBeenCalledTimes(2);
});

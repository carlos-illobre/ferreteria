// RF-SC-23 RF-SC-36 (CU-25): «Salir» asks when something stays on this device.
import { afterEach, expect, it, vi } from "vitest";
import type { KeptHere } from "@domain/Offline/keptHere";
import { answerOfflineLeave, askOfflineLeave, leavingOffline } from "./leavingOffline";

const settle = vi.hoisted(() => vi.fn());
vi.mock("@domain/Offline/offlineSales", () => ({ offlineSales: { settle } }));
const left = (rest: Partial<Record<keyof KeptHere, unknown>>): void =>
  void settle.mockResolvedValue({
    sales: [],
    others: 0,
    unreadable: [],
    closedAccount: [],
    leftBehind: 0,
    ...rest,
  });

afterEach(() => vi.clearAllMocks());

it("with nothing of theirs left, they leave; another person's says nothing", async () => {
  left({ others: 2, closedAccount: [1] });
  expect(await askOfflineLeave()).toBe(true);
  settle.mockResolvedValue(null);
  expect(await askOfflineLeave()).toBe(true);
  expect(leavingOffline.value).toBeNull();
});

it.each([true, false])("asks, and does what they say: %s", async (isLeaving) => {
  left({ sales: [{}, {}], unreadable: [4] });
  const asked = askOfflineLeave();
  await vi.waitFor(() => expect(leavingOffline.value).toEqual({ sales: 2, unreadable: 1 }));
  expect(await askOfflineLeave()).toBe(false);
  answerOfflineLeave(isLeaving);
  expect(await asked).toBe(isLeaving);
  expect(leavingOffline.value).toBeNull();
  answerOfflineLeave(true);
});

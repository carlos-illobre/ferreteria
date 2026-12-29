// RF-GE-13: leaving with unsaved changes asks once, whoever has them; staying keeps them.
import { afterEach, expect, it, vi } from "vitest";
import { leaveGuard } from "./leaveGuard";

afterEach(leaveGuard.stay);

it("RF-GE-13: with nothing to lose it goes on at once", () => {
  const go = vi.fn();
  const takeBack = leaveGuard.declare(() => false);
  leaveGuard.leave(go);
  expect([go.mock.calls.length, leaveGuard.asking.value]).toEqual([1, null]);
  takeBack();
});

it("RF-GE-13: with something to lose it asks: staying goes nowhere, discarding goes on once", () => {
  const go = vi.fn();
  const takeBack = leaveGuard.declare(() => true);
  leaveGuard.leave(go);
  expect([go.mock.calls.length, leaveGuard.asking.value]).toEqual([0, go]);
  leaveGuard.stay();
  leaveGuard.discard();
  expect(go).not.toHaveBeenCalled();
  leaveGuard.leave(go);
  leaveGuard.discard();
  expect([go.mock.calls.length, leaveGuard.asking.value]).toEqual([1, null]);
  takeBack();
  leaveGuard.leave(go);
  expect(go).toHaveBeenCalledTimes(2);
});

// RNF-33: the machine's own seconds, whole, which no change of its clock moves.
import { expect, it, vi } from "vitest";
import { machineUptime } from "./machineUptime";

it("RNF-33: whole seconds, that the clock does not move", () => {
  const before = machineUptime.seconds();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2037-01-01T00:00:00.000Z") });
  const after = machineUptime.seconds();
  vi.useRealTimers();
  expect(Number.isInteger(before) && before > 0).toBe(true);
  expect(after - before).toBeLessThan(60);
});

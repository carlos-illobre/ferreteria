// RNF-33: the machine's own seconds, whole, which no change of its clock moves, and which start it is.
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { machineUptime } from "./machineUptime";

vi.mock("node:fs", { spy: true });
afterEach(() => vi.resetAllMocks());

it("RNF-33: whole seconds, that the clock does not move", () => {
  const before = machineUptime.seconds();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2037-01-01T00:00:00.000Z") });
  const after = machineUptime.seconds();
  vi.useRealTimers();
  expect(Number.isInteger(before) && before > 0).toBe(true);
  expect(after - before).toBeLessThan(60);
});

it("RNF-33: the same start while the machine is on; a system that does not say it is always the same", () => {
  vi.mocked(readFileSync).mockReturnValueOnce("uno\n");
  expect(machineUptime.boot()).toBe("uno");
  vi.mocked(readFileSync).mockImplementationOnce(() => {
    throw new Error("ENOENT");
  });
  expect(machineUptime.boot()).toBe("");
});

// RF-SC-06, RF-SC-13: a page that opens sends what this device kept, and takes from the stock what still waits.
import { afterEach, expect, it, vi } from "vitest";
import { startOffline } from "./startOffline";

const mocks = vi.hoisted(() => ({
  start: vi.fn(async () => undefined),
  waiting: vi.fn(async (): Promise<{ lines: string[] }[]> => []),
  syncCatalog: vi.fn(async () => undefined),
  soldHere: vi.fn(),
}));
vi.mock("@domain/Offline/offlineSales", () => ({ offlineSales: mocks }));
vi.mock("@domain/DeviceCatalog/deviceCatalog", () => mocks);
vi.mock("@domain/DeviceCatalog/soldHere", () => mocks);

afterEach(() => vi.clearAllMocks());

it("with nothing waiting, the catalog is not asked for", async () => {
  await startOffline();
  expect(mocks.start).toHaveBeenCalledOnce();
  expect(mocks.syncCatalog).not.toHaveBeenCalled();
});

it("what still waits is taken from the stock, once the catalog is there", async () => {
  mocks.waiting.mockResolvedValueOnce([{ lines: ["a"] }, { lines: ["b"] }]);
  await startOffline();
  expect(mocks.soldHere.mock.calls).toEqual([
    [["a"], 1],
    [["b"], 1],
  ]);
});

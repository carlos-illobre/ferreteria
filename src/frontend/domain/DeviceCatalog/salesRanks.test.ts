// RF-VE-14, ADR-0029 §8: the best sellers on the device: kept with the catalog, so the finder orders by them without
// internet too, and gone with it.
import { afterEach, expect, it, vi } from "vitest";
import type { CatalogChanges } from "@shared/catalog/types";
import { mockRows } from "./mocks/mockRows";

vi.mock("./mocks/catalogApi", { spy: true });
vi.mock("./mocks/catalogDb", { spy: true });

const fresh = async () => {
  vi.resetModules();
  const page = {
    api: await import("./catalogApi"),
    db: await import("./catalogDb"),
    device: await import("./deviceCatalog"),
  };
  await page.device.catalogReader(true, false);
  return page;
};
const nothingNew: CatalogChanges = { databaseId: "invented", version: 1, rows: [], deletedIds: [] };

afterEach(() => vi.clearAllMocks());

it("come with the changes, are kept, and only their mark is sent the next time", async () => {
  const { api, db, device } = await fresh();
  const changed = { ...nothingNew, bestSellers: { mark: "a1", ids: ["p3", "p1"] } };
  vi.mocked(api.getChanges).mockResolvedValueOnce(changed);
  await device.syncCatalog();
  expect([...device.salesRanks.value]).toEqual([
    ["p3", 0],
    ["p1", 1],
  ]);
  expect(db.writeCatalog).toHaveBeenLastCalledWith(changed, false);
  // Without them in the answer, they are the same.
  await device.syncCatalog();
  expect(device.salesRanks.value.size).toBe(2);
  expect(vi.mocked(api.getChanges).mock.calls).toEqual([
    [1, ""],
    [1, "a1"],
  ]);
});

it("without internet, the ones kept are used", async () => {
  const { api, db, device } = await fresh();
  const bestSellers = { mark: "a1", ids: ["p2"] };
  vi.mocked(db.readCatalog).mockResolvedValueOnce({
    databaseId: "invented",
    version: 1,
    rows: mockRows,
    bestSellers,
  });
  vi.mocked(api.getChanges).mockRejectedValueOnce(new Error("offline"));
  await device.syncCatalog();
  expect([...device.salesRanks.value]).toEqual([["p2", 0]]);
});

it("RNF-29: another account does not get the ones of before", async () => {
  const { api, device } = await fresh();
  vi.mocked(api.getChanges).mockResolvedValueOnce({
    ...nothingNew,
    bestSellers: { mark: "a1", ids: ["p2"] },
  });
  await device.syncCatalog();
  await device.catalogReader(true, true);
  expect(device.salesRanks.value.size).toBe(0);
  await device.syncCatalog();
  expect(vi.mocked(api.getChanges).mock.lastCall).toEqual([1, ""]);
});

// The catalog on the device once a copy takes the place of the server's database (RF-CF-14, ADR-0029 §4; S7 UI-3), in
// production too: its version alone cannot tell, since the copy may be ahead of the device.
import { afterEach, expect, it, vi } from "vitest";
import type { CatalogRow } from "@shared/catalog/types";
import { mockRows } from "./mocks/mockRows";

vi.mock("./mocks/catalogApi", { spy: true });
vi.mock("./mocks/catalogDb", { spy: true });

// A page just opened, whose account may read the catalog.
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
const [first, second] = mockRows as [CatalogRow, CatalogRow];
// The database of the mocks' server.
const databaseId = "invented";

afterEach(() => {
  vi.clearAllMocks();
});

// The auditors' case: the device has 9999.99 at version 2; a copy at version 6 where it was always 2759.44 is
// restored, and the same account signs in again.
it("RF-VE-01, RF-CF-14, ADR-0029 §4 (S7 UI-3): after a restore, even of a database ahead, it downloads everything again", async () => {
  const { api, db, device } = await fresh();
  const tried = { ...first, listPrice: 9999.99 };
  const copied = { ...first, listPrice: 2759.44 };
  vi.mocked(db.readCatalog).mockResolvedValueOnce({ databaseId: "before", version: 2, rows: [tried] });
  vi.mocked(api.getChanges).mockResolvedValueOnce({
    databaseId: "restored",
    version: 6,
    rows: [second],
    deletedIds: [],
  });
  vi.mocked(api.getFull).mockResolvedValueOnce({
    databaseId: "restored",
    version: 6,
    rows: [copied, second],
  });
  await device.syncCatalog();
  expect(device.deviceRows.value).toEqual([copied, second]);
  vi.mocked(api.getChanges).mockResolvedValueOnce({
    databaseId: "restored",
    version: 7,
    rows: [],
    deletedIds: [second.id],
  });
  await device.syncCatalog();
  expect(api.getFull).toHaveBeenCalledOnce();
  expect(device.deviceRows.value).toEqual([copied]);
});

it("ADR-0029 §4 (S7 UI-3): a copy kept before the identifier existed is downloaded again, once", async () => {
  const { api, db, device } = await fresh();
  vi.mocked(db.readCatalog).mockResolvedValueOnce({ databaseId: null, version: 4, rows: [first] });
  vi.mocked(api.getFull).mockResolvedValueOnce({ databaseId, version: 4, rows: [second] });
  await device.syncCatalog();
  await device.syncCatalog();
  expect(api.getFull).toHaveBeenCalledOnce();
  expect(device.deviceRows.value).toEqual([second]);
});

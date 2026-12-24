// Whether the device's catalog is in (RF-LP-19, RF-VE-01, ADR-0029 §2–4): a device that never had it is not, until
// the first download ends; a kept copy is, once read. Escanear waits for it before saying a code is unknown
// (RF-VE-10). Like a real device, this page starts with no rows (mocks mode starts with the invented ones).
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CatalogRow, FullCatalog } from "@shared/catalog/types";
import type * as MockDb from "./mocks/catalogDb";
import { mockRows } from "./mocks/mockRows";

vi.mock("./mocks/catalogApi", { spy: true });
vi.mock("./mocks/catalogDb", async (original) => {
  const db = await original<typeof MockDb>();
  return { ...db, firstRows: [], readCatalog: vi.fn(db.readCatalog) };
});

// A page just opened on a device, whose account arrived and may read the catalog.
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
const [first] = mockRows as [CatalogRow];
const full: FullCatalog = { databaseId: "invented", version: 5, rows: [first] };

afterEach(() => {
  vi.clearAllMocks();
});

describe("the catalog is in (RF-LP-19, RF-VE-01)", () => {
  it("RF-LP-19 RF-VE-10: a device without a copy is not ready while the first download lasts, and is once it ends", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    let finish = (): void => undefined;
    vi.mocked(api.getFull).mockImplementationOnce(
      () => new Promise((resolve) => (finish = () => resolve(full))),
    );
    expect(device.isCatalogReady.value).toBe(false);
    const synced = device.syncCatalog();
    await vi.waitFor(() => expect(device.catalogPrep.value).not.toBeNull());
    expect(device.isCatalogReady.value).toBe(false);
    finish();
    await synced;
    expect(device.isCatalogReady.value).toBe(true);
  });

  it("ADR-0029 §2: a kept copy is ready as soon as it is read", async () => {
    const { db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce({ databaseId: "invented", version: 4, rows: [first] });
    await device.syncCatalog();
    expect(device.isCatalogReady.value).toBe(true);
  });

  it("RF-LP-19: a first download cut by the connection leaves it not ready", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    vi.mocked(api.getFull).mockRejectedValueOnce(new Error("offline"));
    await device.syncCatalog();
    expect(device.isCatalogReady.value).toBe(false);
  });

  it("RNF-29: another account's copy goes, and the catalog is not ready until this one's arrives", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce({ databaseId: "invented", version: 4, rows: [first] });
    await device.syncCatalog();
    await device.catalogReader(true, true);
    expect(device.isCatalogReady.value).toBe(false);
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    vi.mocked(api.getFull).mockResolvedValueOnce(full);
    await device.syncCatalog();
    expect(device.isCatalogReady.value).toBe(true);
  });
});

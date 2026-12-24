// The catalog on the device only for an account that may read it (catalogReaders), and never another account's copy
// (ADR-0047 §3, RNF-29; S1 UI-1, UI-12): app/session.ts says who may, once the account arrives and whenever it changes.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CatalogRow } from "@shared/catalog/types";
import { mockRows } from "./mocks/mockRows";

vi.mock("./mocks/catalogApi", { spy: true });
vi.mock("./mocks/catalogDb", { spy: true });

// A page just opened: nobody is in yet.
const opened = async () => {
  vi.resetModules();
  return {
    api: await import("./catalogApi"),
    db: await import("./catalogDb"),
    device: await import("./deviceCatalog"),
  };
};
// Its account arrived, and may read the catalog.
const fresh = async () => {
  const page = await opened();
  await page.device.catalogReader(true, false);
  return page;
};
const [first, second] = mockRows as [CatalogRow, CatalogRow];
const idsOf = (rows: CatalogRow[]): string[] => rows.map(({ id }) => id);

afterEach(() => {
  vi.clearAllMocks();
});

describe("who may read it (ADR-0047 §3, RNF-29)", () => {
  it("UI-12 ADR-0047 §4: a sync asked before the account arrives waits for it, then runs", async () => {
    const { api, device } = await opened();
    let isDone = false;
    const synced = device.syncCatalog().then(() => (isDone = true));
    await Promise.resolve();
    expect(isDone).toBe(false);
    expect(api.getChanges).not.toHaveBeenCalled();
    await device.catalogReader(true, false);
    await synced;
    expect(api.getChanges).toHaveBeenCalledOnce();
  });

  it("S1 UI-1 RNF-29: an account that may no longer read it forgets the copy and the rows, and asks nothing", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce({ databaseId: "invented", version: 4, rows: [first] });
    await device.syncCatalog();
    vi.clearAllMocks();
    await device.catalogReader(false, false);
    expect(db.deleteCatalog).toHaveBeenCalledOnce();
    expect(device.deviceRows.value).toBe(db.firstRows);
    void device.syncCatalog();
    await device.catalogReader(false, false);
    expect(api.getChanges).not.toHaveBeenCalled();
  });

  it("S1 UI-1 RNF-29: another account forgets the copy of the one before and downloads it whole", async () => {
    const { api, db, device } = await fresh();
    await device.syncCatalog();
    vi.clearAllMocks();
    await device.catalogReader(true, true);
    expect(db.deleteCatalog).toHaveBeenCalledOnce();
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    vi.mocked(api.getFull).mockResolvedValueOnce({ databaseId: "invented", version: 7, rows: [second] });
    await device.syncCatalog();
    expect(idsOf(device.deviceRows.value)).toEqual([second.id]);
  });

  it("RF-US-24: a sync asked without the permission runs once the permission arrives", async () => {
    const { api, device } = await opened();
    await device.catalogReader(false, false);
    const synced = device.syncCatalog();
    await device.catalogReader(true, false);
    await synced;
    expect(api.getChanges).toHaveBeenCalledOnce();
  });
});

// The catalog on the device (ADR-0029 §2–4, RF-LP-19), in mocks mode: the copy kept, what changed since its
// version, the first download with its progress and a download cut by the connection.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CatalogRow, FullCatalog } from "@shared/catalog/types";
import { mockRows } from "./mocks/mockRows";

vi.mock("./mocks/catalogApi", { spy: true });
vi.mock("./mocks/catalogDb", { spy: true });

// A page just opened, whose account arrived and may read the catalog (catalogReader.test.ts: who may).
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
// The database of the mocks' server, and another one.
const databaseId = "invented";
const idsOf = (rows: CatalogRow[]): string[] => rows.map(({ id }) => id);

afterEach(() => {
  vi.clearAllMocks();
});

describe("catching up (ADR-0029 §2–3)", () => {
  it("ADR-0029 §2: with its copy, the device asks only for what changed since its version", async () => {
    const { api, device } = await fresh();
    const changed = { ...first, name: "Cemento de contacto nuevo" };
    vi.mocked(api.getChanges).mockResolvedValueOnce({
      databaseId,
      version: 3,
      rows: [changed],
      deletedIds: [second.id],
    });
    await device.syncCatalog();
    expect(device.deviceRows.value.find(({ id }) => id === first.id)?.name).toBe("Cemento de contacto nuevo");
    expect(idsOf(device.deviceRows.value)).not.toContain(second.id);
    await device.syncCatalog();
    expect(vi.mocked(api.getChanges).mock.calls).toEqual([
      [1, ""],
      [3, ""],
    ]);
    expect(device.catalogPrep.value).toBeNull();
  });

  it("ADR-0029 §3: a sync asked for while one runs runs once more after it", async () => {
    const { api, device } = await fresh();
    await Promise.all([device.syncCatalog(), device.syncCatalog(), device.syncCatalog()]);
    await vi.waitFor(() => expect(api.getChanges).toHaveBeenCalledTimes(2));
  });

  it("ADR-0029 §4: a server behind the device's version sends the whole catalog again", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce({ databaseId, version: 4, rows: [first] });
    vi.mocked(api.getChanges).mockResolvedValueOnce({ databaseId, version: 0, rows: [], deletedIds: [] });
    vi.mocked(api.getFull).mockResolvedValueOnce({ databaseId, version: 2, rows: [second] });
    await device.syncCatalog();
    expect(idsOf(device.deviceRows.value)).toEqual([second.id]);
    await device.syncCatalog();
    expect(vi.mocked(api.getChanges).mock.calls).toEqual([
      [4, ""],
      [2, ""],
    ]);
  });

  it("ADR-0029 §3: an update that fails keeps the rows, for the next one", async () => {
    const { api, device } = await fresh();
    vi.mocked(api.getChanges).mockRejectedValueOnce(new Error("offline"));
    await device.syncCatalog();
    const kept = device.deviceRows.value;
    vi.mocked(api.getChanges).mockRejectedValueOnce(new Error("offline"));
    await device.syncCatalog();
    expect(device.deviceRows.value).toBe(kept);
  });
});

describe("the first download (ADR-0029 §4, RF-LP-19)", () => {
  const full: FullCatalog = { databaseId, version: 5, rows: [first] };

  it("RF-LP-19: without a copy it downloads everything, telling how much came, and keeps it", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    const seen: unknown[] = [];
    vi.mocked(api.getFull).mockImplementationOnce(async (onProgress) => {
      seen.push(device.catalogPrep.value);
      onProgress(40);
      seen.push(device.catalogPrep.value);
      return full;
    });
    await device.syncCatalog();
    expect(seen).toEqual([
      { percent: 0, isStopped: false },
      { percent: 40, isStopped: false },
    ]);
    expect([device.catalogPrep.value, idsOf(device.deviceRows.value)]).toEqual([null, [first.id]]);
    expect(db.writeCatalog).toHaveBeenCalledWith({ ...full, deletedIds: [] }, true);
  });

  it("RF-LP-19: cut by the connection it says so, and starts again by itself when it comes back", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    vi.mocked(api.getFull).mockImplementationOnce(async (onProgress) => {
      onProgress(62);
      throw new Error("offline");
    });
    await device.syncCatalog();
    expect(device.catalogPrep.value).toEqual({ percent: 62, isStopped: true });
    vi.mocked(api.getFull).mockResolvedValueOnce(full);
    vi.mocked(api.whenOnline).mock.calls[0]?.[0]?.();
    await vi.waitFor(() => expect(device.catalogPrep.value).toBeNull());
    expect(idsOf(device.deviceRows.value)).toEqual([first.id]);
  });

  it("RF-LP-19: without storage the device still downloads and uses the rows", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockRejectedValueOnce(new Error("no storage"));
    vi.mocked(db.writeCatalog).mockRejectedValueOnce(new Error("no storage"));
    vi.mocked(api.getFull).mockResolvedValueOnce(full);
    await device.syncCatalog();
    expect(idsOf(device.deviceRows.value)).toEqual([first.id]);
  });
});

describe("«Salir» (RNF-29)", () => {
  it("RNF-29: the device forgets its copy, and the next session downloads it all again (ADR-0029 §4)", async () => {
    const { api, db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce({ databaseId, version: 4, rows: [first] });
    await device.syncCatalog();
    await device.forgetCatalog();
    expect(db.deleteCatalog).toHaveBeenCalledOnce();
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    vi.mocked(api.getFull).mockResolvedValueOnce({ databaseId, version: 6, rows: [second] });
    // S11 NEW-4: nothing is asked for until somebody is in again.
    const next = device.syncCatalog();
    expect(api.getFull).not.toHaveBeenCalled();
    await device.catalogReader(true, false);
    await next;
    expect(idsOf(device.deviceRows.value)).toEqual([second.id]);
  });

  it("RNF-29: a sync still running ends first, so it cannot write the copy back", async () => {
    const { db, device } = await fresh();
    vi.mocked(db.readCatalog).mockResolvedValueOnce(null);
    const order: string[] = [];
    vi.mocked(db.writeCatalog).mockImplementationOnce(async () => void order.push("write"));
    vi.mocked(db.deleteCatalog).mockImplementationOnce(async () => void order.push("delete"));
    void device.syncCatalog();
    await device.forgetCatalog();
    expect(order).toEqual(["write", "delete"]);
  });

  it("RNF-29: without storage there is nothing to forget, and nothing breaks", async () => {
    const { db, device } = await fresh();
    vi.mocked(db.deleteCatalog).mockRejectedValueOnce(new Error("no storage"));
    await expect(device.forgetCatalog()).resolves.toBeUndefined();
  });
});

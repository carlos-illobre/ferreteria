// ADR-0029 §1, RNF-29: the device's copy of the catalog when its storage fails, or is another than expected.
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, expect, it, vi } from "vitest";
import { changesOf, page, plain, read, row, rowsOf, writtenBefore } from "./catalogStoreFixtures";

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

// The transaction of the first call falls.
const falls = (method: "get" | "put"): void => {
  const real = IDBObjectStore.prototype[method] as (...given: unknown[]) => IDBRequest;
  vi.spyOn(IDBObjectStore.prototype, method).mockImplementationOnce(function (
    this: IDBObjectStore,
    ...given: unknown[]
  ) {
    queueMicrotask(() => this.transaction.abort());
    return real.apply(this, given);
  });
};

it.each(["get", "put"] as const)(
  "ADR-0029 §1: a write cut in its %s leaves what was there",
  async (method) => {
    await (await page()).writeCatalog(changesOf(5, rowsOf(3)), true);
    const { writeCatalog } = await page();
    falls(method);
    await expect(writeCatalog(changesOf(6, [row(1, 9)]), false)).rejects.toBeDefined();
    expect(await read()).toEqual({ version: 5, rows: plain(rowsOf(3)), isSlow: false });
  },
);

it("ADR-0029 §4: a copy kept before the database's identifier existed says so", async () => {
  await writtenBefore(5, rowsOf(1), { databaseId: null });
  expect((await (await page()).readCatalog())?.databaseId).toBeNull();
});

it("RNF-29: a copy that cannot be opened is refused, and signing out deletes it all the same", async () => {
  await writtenBefore(5, rowsOf(1), { format: 2 });
  const { deleteCatalog, readCatalog } = await page();
  await expect(readCatalog()).rejects.toMatchObject({ name: "VersionError" });
  await deleteCatalog();
  expect(await indexedDB.databases()).toEqual([]);
});

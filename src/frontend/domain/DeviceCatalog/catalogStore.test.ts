// ADR-0029 §1, RNF-29: the device's copy of the catalog in IndexedDB. Reading thousands of rows one by one is what kept
// Vender's finder waiting on each page opened, so what is checked is that they are not: only the first time after
// something wrote them without the piece they are read from. And that the piece never says anything else than the rows.
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, expect, it, vi } from "vitest";
import { changesOf, oneByOne, page, plain, read, row, rowsOf, writtenBefore } from "./catalogStoreFixtures";

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

it("ADR-0029 §1: a device without a copy has none", async () => {
  expect(await (await page()).readCatalog()).toBeNull();
});

it("ADR-0029 §1: once downloaded, the next page has every row as it came, without going one by one", async () => {
  const bestSellers = { mark: "m", ids: ["p-00001"] };
  await (await page()).writeCatalog({ ...changesOf(5, rowsOf(3)), bestSellers }, true);
  expect(await (await page()).readCatalog()).toEqual({
    ...{ databaseId: "one", version: 5, rows: rowsOf(3), bestSellers },
  });
  expect(oneByOne).not.toHaveBeenCalled();
});

it("ADR-0029 §2: what changed, came in or went since is read over it", async () => {
  await (await page()).writeCatalog(changesOf(5, rowsOf(3)), true);
  const { writeCatalog } = await page();
  await writeCatalog(changesOf(6, [row(1, 9), row(7)]), false);
  await writeCatalog(changesOf(7, [row(1, 8)], ["p-00000"]), false);
  await writeCatalog(changesOf(7, []), false);
  expect(await read()).toEqual({ version: 7, rows: plain([row(1, 8), row(2), row(7)]), isSlow: false });
});

it("ADR-0029 §1: a copy of the app before opens as it is, and faster from the next time", async () => {
  await writtenBefore(5, rowsOf(3));
  const { readCatalog, writeCatalog } = await page();
  expect(await readCatalog()).toMatchObject({ databaseId: "one", version: 5, rows: rowsOf(3) });
  expect(oneByOne).toHaveBeenCalled();
  await writeCatalog(changesOf(6, [row(1, 9)], ["p-00002"]), false);
  expect(await read()).toEqual({ version: 6, rows: plain([row(0), row(1, 9)]), isSlow: false });
});

it("ADR-0029 §1: what a tab of the app before writes is never lost: the rows are read instead", async () => {
  await (await page()).writeCatalog(changesOf(5, rowsOf(3)), true);
  await writtenBefore(6, [row(1, 9)]);
  const { writeCatalog } = await page();
  await writeCatalog(changesOf(7, [row(2, 9)]), false);
  expect(await read()).toEqual({ version: 7, rows: plain([row(0), row(1, 9), row(2, 9)]), isSlow: true });
});

it("ADR-0029 §4: the catalog of another database takes the place of all of it", async () => {
  const { writeCatalog } = await page();
  await writeCatalog(changesOf(5, rowsOf(3)), true);
  await writeCatalog({ ...changesOf(5, [row(8)]), databaseId: "two" }, true);
  expect(await read()).toEqual({ version: 5, rows: plain([row(8)]), isSlow: false });
});

it("ADR-0029 §1: after many changes the piece is made again; after a whole list, the rows are read once", async () => {
  await (await page()).writeCatalog(changesOf(5, rowsOf(1500)), true);
  const some = rowsOf(150).map((each) => ({ ...each, stock: 9 }));
  await (await page()).writeCatalog(changesOf(6, some), false);
  const { readCatalog, writeCatalog } = await page();
  await readCatalog();
  await writeCatalog(changesOf(7, []), false);
  const gets = vi.spyOn(IDBObjectStore.prototype, "get");
  expect((await read()).rows).toEqual(plain([...some, ...rowsOf(1500).slice(150)]));
  expect([gets.mock.calls.length < 10, oneByOne.mock.calls.length]).toEqual([true, 0]);
  const all = rowsOf(1500).map((each) => ({ ...each, stock: 7 }));
  await (await page()).writeCatalog(changesOf(8, all), false);
  expect(await read()).toEqual({ version: 8, rows: plain(all), isSlow: true });
});

it("ADR-0029 §2: changes that come while the piece is being made are not lost", async () => {
  const { writeCatalog } = await page();
  await Promise.all([
    writeCatalog(changesOf(5, rowsOf(3)), true),
    writeCatalog(changesOf(6, [row(1, 9)]), false),
    writeCatalog(changesOf(7, [], ["p-00002"]), false),
  ]);
  expect(await read()).toMatchObject({ version: 7, rows: plain([row(0), row(1, 9)]) });
});

it("RNF-29: signing out leaves nothing, not even what was still being made", async () => {
  const { deleteCatalog, writeCatalog } = await page();
  const writing = writeCatalog(changesOf(5, rowsOf(3)), true).catch(() => undefined);
  await vi.waitFor(async () => expect((await indexedDB.databases()).length).toBe(1));
  await deleteCatalog();
  await writing;
  expect(await indexedDB.databases()).toEqual([]);
  await writeCatalog(changesOf(6, [row(4)]), false);
  expect(await read()).toMatchObject({ rows: plain([row(4)]) });
});

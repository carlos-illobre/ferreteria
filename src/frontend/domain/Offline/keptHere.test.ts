// RF-SC-03 RF-SC-12 RF-SC-23 RF-SC-32 RF-SC-34 RF-SC-36 (CU-25): what the screens know of what waits, on a real device's database.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openQueueDb, written } from "@modules/offline-queue/client/queueDb";
import type { OfflineSale } from "./offlineSales";
import { accountOf, newDevice, openPage, type TestPage } from "./offlineTestDevice";

const sale: OfflineSale = {
  lines: [
    {
      ...{ productId: "p", quantity: 1, markup: 50 },
      ...{ manualPrice: null, supplierDiscount: null, unitPrice: 10 },
    },
  ],
  ...{ paymentMethod: "cash", invoiceType: "B", customerId: null, surcharge: 0, total: 10 },
};
const [one, two] = ["019413f0-0000-7000-8000-000000000001", "019413f0-0000-7000-8000-000000000002"];

const signedIn = async (session = "s1"): Promise<TestPage> => {
  const page = await openPage();
  await page.offlineDevice.keep(accountOf(session));
  return page;
};
const plant = async (order: number): Promise<void> => {
  const db = await openQueueDb("ferrebress-queue");
  await written(db, ["entries"], async (transaction) => {
    transaction.objectStore("entries").put({ order });
  });
};

beforeEach(() => newDevice());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("what waits", () => {
  it("RF-SC-12: each sale, the last one first; undone, it goes from the list", async () => {
    const { offlineSales } = await signedIn();
    const { keptHere } = await import("./keptHere");
    await offlineSales.add(one, sale);
    await offlineSales.add(two, { ...sale, total: 20 });
    await vi.waitFor(() => expect(keptHere.now.value.sales.map(({ id }) => id)).toEqual([two, one]));
    expect(keptHere.now.value.sales[1]).toMatchObject({ products: 1, paymentMethod: "cash", total: 10 });
    await offlineSales.undo(two);
    await vi.waitFor(() => expect(keptHere.now.value.sales).toHaveLength(1));
  });

  it("RF-SC-34: another day the device remembers when it was, and tells it once it went", async () => {
    await (await signedIn()).offlineSales.add(one, sale);
    const { lastKeptDay } = await import("./lastKeptDay");
    expect(lastKeptDay.read()).toMatch(/^\d{4}-\d\d-\d\d$/);
    const today = await signedIn("s2");
    const { offlineNews } = await import("./offlineNews");
    today.send.mockResolvedValue({
      result: "recorded",
      answer: { saleId: one, total: 10, doneAt: "2026-12-15T15:00:00.000Z" },
    });
    await today.offlineSales.start();
    expect(offlineNews.told.value).toMatchObject({ sales: 1, total: 10, isBack: false });
  });

  it("RF-SC-24: whoever leaves takes it from the screen; without a database there is nothing", async () => {
    const { offlineSales, offlineDevice } = await signedIn();
    const { keptHere } = await import("./keptHere");
    await offlineSales.add(one, sale);
    await keptHere.refresh();
    await offlineDevice.forget();
    expect(keptHere.now.value.sales).toEqual([]);
    expect(await keptHere.refresh()).toMatchObject({ sales: [], others: 1 });
    vi.stubGlobal("indexedDB", undefined);
    await openPage();
    const { keptHere: broken } = await import("./keptHere");
    expect(await broken.refresh()).toMatchObject({ sales: [], others: 0 });
  });
});

describe("«Salir»", () => {
  it("RF-SC-23: with internet it goes first; in a cut it stays, and nothing is asked", async () => {
    const { offlineSales, serverContact, send } = await signedIn();
    await offlineSales.add(one, sale);
    await offlineSales.finish(one);
    await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
    expect((await offlineSales.settle())?.sales).toEqual([]);
    serverContact.onSilence();
    await offlineSales.add(two, sale);
    expect((await offlineSales.settle())?.sales).toHaveLength(1);
    expect(send).toHaveBeenCalledOnce();
    vi.stubEnv("VITE_OFFLINE", "");
    serverContact.onAnswer(null);
    expect(await offlineSales.settle()).toBeNull();
    expect(send).toHaveBeenCalledOnce();
  });
});

describe("RF-SC-36: what nobody can read", () => {
  it("goes once the server heard it; without it, it stays", async () => {
    const { offlineSales } = await signedIn();
    const { offlineRequests } = await import("./offlineRequests");
    const { keptHere } = await import("./keptHere");
    await plant(3);
    expect((await keptHere.refresh()).unreadable).toEqual([3]);
    const discard = vi.spyOn(offlineRequests, "discard").mockRejectedValueOnce(new Error("offline"));
    await expect(offlineSales.discard([3], "unreadable")).rejects.toThrow();
    expect((await keptHere.refresh()).unreadable).toEqual([3]);
    discard.mockResolvedValue();
    await offlineSales.discard([3], "unreadable");
    expect(discard).toHaveBeenLastCalledWith(1, "unreadable");
    expect(keptHere.now.value.unreadable).toEqual([]);
  });
});

describe("the switch", () => {
  it("RF-SC-03: switched off, nothing new is kept and the copy goes; what waited is still sent", async () => {
    const page = await signedIn();
    await page.offlineSales.add(one, sale);
    expect(page.offlineDevice.isReady.value).toBe(true);
    const off = { ...accountOf("s1"), offline: { isOn: false, hours: 12 } };
    await page.offlineDevice.keep(off);
    await page.offlineDevice.keep(off);
    expect(page.offlineDevice.isReady.value).toBe(false);
    expect(await page.offlineSales.isReady()).toBe(false);
    await page.offlineSales.start();
    expect(page.send).toHaveBeenCalledOnce();
    await page.offlineDevice.keep(accountOf("s1"));
    expect(page.offlineDevice.isReady.value).toBe(true);
  });

  it("ADR-0060 §2: on, the browser is asked not to delete it; a build without it keeps nothing", async () => {
    const persist = vi.fn(async () => true);
    vi.stubGlobal("navigator", { ...navigator, storage: { persist } });
    await signedIn();
    expect(persist).toHaveBeenCalledOnce();
    vi.stubEnv("VITE_OFFLINE", "");
    const { offlineDevice, key } = await openPage();
    await offlineDevice.keep(accountOf("s9"));
    expect(key).not.toHaveBeenCalled();
  });
});

it("RF-SC-32: «Listo» only after an entry in a cut, once everything is on the device, and once", async () => {
  await openPage();
  const { enteredInCut } = await import("./enteredInCut");
  enteredInCut.start();
  await signedIn();
  const plain = (await import("./enteredInCut")).enteredInCut;
  plain.start();
  expect(plain.isReady.value).toBe(false);
  plain.note();
  const { offlineDevice } = await openPage();
  const entered = (await import("./enteredInCut")).enteredInCut;
  entered.start();
  expect(entered.isReady.value).toBe(false);
  await offlineDevice.keep(accountOf("s1"));
  expect(entered.isReady.value).toBe(true);
  entered.seen();
  entered.start();
  expect(entered.isReady.value).toBe(false);
});

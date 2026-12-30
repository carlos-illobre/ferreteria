// CU-25 RF-SC-07 RF-SC-08 RF-SC-13 RF-SC-17 (ADR-0060 §1, §4): the sales this device keeps and sends.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OfflineSale } from "./offlineSales";
import { accountOf, newDevice, openPage, type TestPage } from "./offlineTestDevice";

const sale: OfflineSale = {
  lines: [
    {
      ...{ productId: "p", quantity: 1, markup: 50 },
      manualPrice: null,
      supplierDiscount: null,
      unitPrice: 10,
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

beforeEach(() => newDevice());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("keeping a sale", () => {
  it("RF-SC-07, RF-SC-09: once it is added it is on the device, also after reloading, and it goes once", async () => {
    const page = await signedIn();
    expect(await page.offlineSales.add(one, sale)).toBe(true);
    page.serverContact.onSilence();
    expect(await page.offlineSales.add(two, sale)).toBe(true);
    const again = await openPage();
    expect(await again.offlineSales.waiting()).toMatchObject([
      { total: 10, isOffline: false },
      { total: 10, isOffline: true },
    ]);
    await again.offlineSales.start();
    expect(again.send).toHaveBeenCalledTimes(2);
    expect(await again.offlineSales.waiting()).toEqual([]);
  });

  it("RF-SC-08: undone, it does not come back; what goes is its empty place", async () => {
    const page = await signedIn();
    await page.offlineSales.add(one, sale);
    expect(await page.offlineSales.undo(one)).toBe(true);
    expect(await page.offlineSales.waiting()).toEqual([]);
    await page.offlineSales.send();
    expect(page.send).toHaveBeenCalledOnce();
    expect(await page.offlineSales.undo(one)).toBe(false);
  });

  it("RF-SC-08: it waits for its «Deshacer», and goes once that is over", async () => {
    const page = await signedIn();
    await page.offlineSales.add(one, sale);
    await page.offlineSales.send();
    expect(page.send).not.toHaveBeenCalled();
    await page.offlineSales.finish(one);
    await vi.waitFor(() => expect(page.send).toHaveBeenCalledOnce());
  });

  it("RF-SC-07: one that takes too long is told as not kept, and undone when it gets written", async () => {
    const page = await signedIn();
    const { offlineKit } = await import("./offlineKit");
    const { queue } = await offlineKit();
    const add = queue.add;
    let isSlow = true;
    vi.spyOn(queue, "add").mockImplementation(async (...what) => {
      await vi.waitFor(() => expect(isSlow).toBe(false), { timeout: 10_000 });
      return add(...what);
    });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const adding = page.offlineSales.add(one, sale);
    await vi.advanceTimersByTimeAsync(4000);
    expect(await adding).toBe(false);
    isSlow = false;
    await vi.advanceTimersByTimeAsync(1000);
    vi.useRealTimers();
    await vi.waitFor(async () => expect((await queue.toSend()).length).toBe(1));
    await vi.waitFor(async () => expect(await page.offlineSales.waiting()).toEqual([]));
  });

  it("RF-SC-03: only with the function on and this sign-in's key; without them, nothing is kept", async () => {
    const page = await signedIn();
    expect(await page.offlineSales.isReady()).toBe(true);
    await page.offlineDevice.forget();
    expect(await page.offlineSales.isReady()).toBe(false);
    expect(await page.offlineSales.add(one, sale)).toBe(false);
    newDevice({ kept: "off" });
    expect(await (await openPage()).offlineSales.isReady()).toBe(false);
    newDevice();
    vi.stubGlobal("indexedDB", undefined);
    const broken = await openPage();
    expect(await broken.offlineSales.isReady()).toBe(false);
    expect(await broken.offlineSales.waiting()).toEqual([]);
    await broken.offlineSales.finish(one);
  });
});

describe("sending", () => {
  it("RF-SC-14: made in a cut, it is told also when the internet is back before its first try", async () => {
    const page = await signedIn();
    const { offlineNews } = await import("./offlineNews");
    page.serverContact.onSilence();
    await page.offlineSales.add(one, sale);
    page.serverContact.onAnswer(null);
    // Back at once: it can still be undone, so it does not go in this round.
    await page.offlineSales.send();
    const answer = { saleId: one, total: 10, doneAt: "2026-12-15T15:00:00.000Z" };
    page.send.mockResolvedValue({ result: "recorded", answer });
    await page.offlineSales.finish(one);
    await vi.waitFor(() =>
      expect(offlineNews.told.value).toMatchObject({ sales: 1, total: 10, isBack: true }),
    );
  });

  it("RF-SC-13, RF-SC-20: nothing while nobody is in, nor in a build without the function", async () => {
    const page = await signedIn();
    await page.offlineSales.add(one, sale);
    page.whoIsIn.value = null;
    await page.offlineSales.start();
    page.whoIsIn.value = "someone";
    vi.stubEnv("VITE_OFFLINE", "");
    await page.offlineSales.start();
    await page.offlineSales.send();
    expect(await page.offlineSales.waiting()).toEqual([]);
    expect(page.send).not.toHaveBeenCalled();
  });

  it("RF-SC-17: without an answer everything stays, and goes the next time", async () => {
    const page = await signedIn();
    await page.offlineSales.add(one, sale);
    page.send.mockResolvedValueOnce(null);
    await page.offlineSales.finish(one);
    expect(await page.offlineSales.waiting()).toHaveLength(1);
    expect(page.close).not.toHaveBeenCalled();
    await page.offlineSales.send();
    expect(await page.offlineSales.waiting()).toEqual([]);
  });

  it("ADR-0060 §3: an earlier sign-in with nothing left is closed, once", async () => {
    const yesterday = await signedIn();
    await yesterday.offlineSales.add(one, sale);
    const today = await signedIn("s2");
    await today.offlineSales.add(two, sale);
    today.close.mockRejectedValueOnce(new Error("offline"));
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61_000 });
    await today.offlineSales.start();
    await today.offlineSales.send();
    await today.offlineSales.send();
    expect(today.send).toHaveBeenCalledTimes(2);
    const [first, second] = today.close.mock.calls;
    expect(today.close).toHaveBeenCalledTimes(2);
    expect(second).toEqual(first);
    expect(first?.[0]).toHaveLength(1);
  });
});

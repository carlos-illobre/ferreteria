// RF-SC-12 RF-SC-24 (CU-25): what the screens show of what waits, when an answer comes after something newer happened.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { QueueAnswer } from "@modules/offline-queue/shared/types";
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
const one = "019413f0-0000-7000-8000-000000000001";

const signedIn = async (session = "s1"): Promise<TestPage> => {
  const page = await openPage();
  await page.offlineDevice.keep(accountOf(session));
  return page;
};

beforeEach(() => newDevice());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("what is asked before and answers late", () => {
  it("RF-SC-24: whoever left in between: their sales do not come back to the screen, nor what happened with them", async () => {
    const { offlineSales, offlineDevice, send } = await signedIn();
    const { keptHere } = await import("./keptHere");
    const { offlineNews } = await import("./offlineNews");
    await offlineSales.add(one, sale);
    const late = keptHere.refresh();
    keptHere.forget();
    expect((await late).sales).toHaveLength(1);
    expect(keptHere.now.value.sales).toEqual([]);
    let answer: (told: QueueAnswer) => void = vi.fn();
    send.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const starting = offlineSales.start();
    await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
    await offlineDevice.forget();
    answer({ result: "review", answer: { doneAt: "2026-12-15T15:00:00.000Z", reasons: ["no_permission"] } });
    await starting;
    expect(offlineNews.told.value).toBeNull();
  });

  it.each(["before", "after"])(
    "RF-SC-34: Ingreso asks what waits %s the server says that nobody is in: it is told that something does",
    async (when) => {
      await (await signedIn()).offlineSales.add(one, sale);
      const { offlineDevice } = await openPage();
      const { keptHere } = await import("./keptHere");
      const asked = when === "before" ? keptHere.refresh() : null;
      const ending = offlineDevice.forget();
      await Promise.all([asked ?? keptHere.refresh(), ending]);
      await vi.waitFor(() => expect(keptHere.now.value).toMatchObject({ sales: [], others: 1 }));
    },
  );

  it("RF-SC-12: the last one asked is what shows", async () => {
    const { offlineSales } = await signedIn();
    const { keptHere } = await import("./keptHere");
    const { queue } = await (await import("./offlineKit")).offlineKit();
    await offlineSales.add(one, sale);
    await vi.waitFor(() => expect(keptHere.now.value.sales).toHaveLength(1));
    const { waiting } = queue;
    let answer = (): void => undefined;
    const slow = new Promise<void>((resolve) => (answer = resolve));
    vi.spyOn(queue, "waiting").mockImplementationOnce(async () => {
      const kept = await waiting();
      await slow;
      return kept;
    });
    const before = keptHere.refresh();
    await vi.waitFor(() => expect(queue.waiting).toHaveBeenCalledOnce());
    await offlineSales.undo(one);
    await keptHere.refresh();
    answer();
    await before;
    expect(keptHere.now.value.sales).toEqual([]);
  });
});

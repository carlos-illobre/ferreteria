// RF-SC-25 (CU-25): what somebody whose account was taken away left on this device.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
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

it("RF-SC-25: of an account taken away: seen, and out of there with whoever may take it out", async () => {
  await (await signedIn()).offlineSales.add(one, sale);
  const { offlineSales, send } = await signedIn("s2");
  const { offlineRequests } = await import("./offlineRequests");
  const { keptHere } = await import("./keptHere");
  const discard = vi.spyOn(offlineRequests, "discard").mockResolvedValue();
  send.mockResolvedValue({ result: "notNow", reason: "closedAccount" });
  await offlineSales.start();
  const { closedAccount, others } = keptHere.now.value;
  expect([closedAccount, others]).toEqual([[1], 0]);
  await offlineSales.discard(closedAccount, "closedAccount");
  expect(discard).toHaveBeenCalledWith(1, "closedAccount");
  expect(keptHere.now.value.closedAccount).toEqual([]);
});

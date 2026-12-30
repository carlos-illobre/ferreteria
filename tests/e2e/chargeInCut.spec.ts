// CU-25 RF-VE-15: a cut that begins or ends with «¿Cobrar $ X?» open: the sale arrives once.
import { expect, test } from "@playwright/test";
import { chargeWindow, confirmCharge } from "./confirmCharge";
import { offlineComputer, type OfflineComputer } from "./offlineComputer";

let computer: OfflineComputer;
test.beforeEach(async ({ browser }) => {
  computer = await offlineComputer.open(browser);
  await offlineComputer.readyToCut(computer);
});
test.afterEach(() => computer.close());

for (const [name, first] of [
  ["begins", false],
  ["ends", true],
] as const)
  test(`a cut that ${name} with the window open`, async () => {
    test.setTimeout(90_000);
    const { page, context } = computer;
    const before = await offlineComputer.sold(page);
    await context.setOffline(first);
    await offlineComputer.sellsCable(page);
    await page.getByRole("button", { name: /^Cobrar \$ [1-9]/ }).click();
    await expect(chargeWindow(page)).toBeVisible();
    await context.setOffline(!first);
    await confirmCharge(page);
    await expect(page.getByText(/^Cobrado · \$/)).toBeVisible();
    await expect(page.getByText("La venta está vacía")).toBeVisible();
    await page.waitForTimeout(6000);
    await context.setOffline(false);
    await page.reload();
    await expect
      .poll(async () => (await offlineComputer.sold(page)).length, { timeout: 40_000 })
      .toBe(before.length + 1);
    await page.waitForTimeout(3000);
    expect((await offlineComputer.sold(page)).length).toBe(before.length + 1);
  });

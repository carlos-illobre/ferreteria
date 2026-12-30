// CU-09, RF-VE-15: «¿Cobrar $ 95.000?», the window before charging a sale. Every test that charges goes through here.
import { expect, type Locator, type Page } from "@playwright/test";

export const chargeWindow = (page: Page): Locator => page.getByRole("dialog", { name: /^¿Cobrar \$/ });

// In its first moments it takes nothing: a second tap in a hurry was meant for what was there before.
export const confirmCharge = async (page: Page): Promise<void> => {
  await expect(chargeWindow(page)).toBeVisible();
  await page.waitForTimeout(650);
  await chargeWindow(page).getByRole("button", { name: "Cobrar", exact: true }).click();
};

// «Cobrar $ 95.000 · Efectivo», and yes.
export const chargeSale = async (page: Page, name: RegExp | string = /^Cobrar \$ [1-9]/): Promise<void> => {
  await page.getByRole("button", { name }).click();
  await confirmCharge(page);
};

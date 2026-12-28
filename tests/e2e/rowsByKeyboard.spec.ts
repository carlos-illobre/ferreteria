// RF-TE-02, RF-TE-15, RF-TE-29 (ADR-0058 §4): the rows that only the mouse could open are reached with Tab, by their
// name, and Enter opens them.
import { expect, type Page, test } from "@playwright/test";
import { signedIn } from "./signedIn";

// Tab, from the start of the page, until the row's name has the cursor.
const tabTo = async (page: Page, name: string): Promise<void> => {
  const row = page.locator("tbody").getByRole("button", { name }).first();
  await row.waitFor();
  for (let i = 0; i < 80; i += 1) {
    await page.keyboard.press("Tab");
    if (await row.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab never reached «${name}»`);
};

const nameOfFirstRow = (page: Page): Promise<string> =>
  page.locator("tbody [data-mark-main]").first().innerText();

test("a customer", async ({ page }) => {
  await signedIn(page, "/customers");
  await tabTo(page, await nameOfFirstRow(page));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/customer\/./);
});

test("a sale of the day", async ({ page }) => {
  await signedIn(page, "/sales");
  await tabTo(page, await nameOfFirstRow(page));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a product of the price history", async ({ page }) => {
  await signedIn(page, "/price-history");
  await tabTo(page, await nameOfFirstRow(page));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/product\/./);
});

test("the mouse still opens a product and a list from anywhere in their row", async ({ page }) => {
  await signedIn(page, "/catalog");
  const second = page.locator("tbody tr").nth(1);
  const name = second.locator("[data-mark-main]");
  await name.click();
  await expect(second).toHaveClass(/isOpen/);
});

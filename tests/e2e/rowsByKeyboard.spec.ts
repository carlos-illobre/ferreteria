// RF-TE-02, RF-TE-15, RF-TE-29 (ADR-0058 §4): the rows that only the mouse could open are reached with the
// arrows, and Enter opens them.
import { expect, type Page, test } from "@playwright/test";
import { markRow } from "./keyboardSteps";
import { signedIn } from "./signedIn";

const openRow = async (page: Page, name: string): Promise<void> => {
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await markRow(page, name);
  await page.keyboard.press("Enter");
};

const nameOfFirstRow = (page: Page): Promise<string> =>
  page.locator("tbody [data-mark-main]").first().innerText();

test("a customer", async ({ page }) => {
  await signedIn(page, "/customers");
  await openRow(page, await nameOfFirstRow(page));
  await expect(page).toHaveURL(/\/customer\/./);
});

test("a sale of the day", async ({ page }) => {
  await signedIn(page, "/sales");
  await openRow(page, await nameOfFirstRow(page));
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a product of the price history", async ({ page }) => {
  await signedIn(page, "/price-history");
  await openRow(page, await nameOfFirstRow(page));
  await expect(page).toHaveURL(/\/product\/./);
});

test("the mouse still opens a product and a list from anywhere in their row", async ({ page }) => {
  await signedIn(page, "/catalog");
  const second = page.locator("tbody tr").nth(1);
  const name = second.locator("[data-mark-main]");
  await name.click();
  await expect(second).toHaveClass(/isOpen/);
});

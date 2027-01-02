// CU-24 part B, «Usar un atajo» (RF-TE-13, RF-TE-20 to RF-TE-25, RF-TE-27): Vender with Alt and a letter, in a real
// browser and with the real server.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openKeyboard, pressAfter } from "./shortcutsPage";
import { keysInUse } from "./signedIn";
import { chargeWindow } from "./confirmCharge";
import { chooseMarkup } from "./markupSteps";

const finder = (page: Page): Locator => page.getByPlaceholder("Buscá un producto para sumarlo");
const letters = (page: Page): Locator => page.locator("[data-shortcut-letter]");
const rows = (page: Page): Locator => page.locator("tbody tr");

const open = async (page: Page, path: string): Promise<void> => {
  await openKeyboard(page, path);
  await keysInUse(page);
};

const openSale = async (page: Page): Promise<void> => {
  await open(page, "/sell");
  await page.keyboard.press("Alt+b");
  await expect(finder(page)).toBeFocused();
  await page.keyboard.type("silicona");
  await page.getByRole("option", { name: /Silicona acética/ }).click();
  await chooseMarkup(page, 100);
};

test("RF-TE-22: the letters show while Alt is held, of what can be used, and go when it comes up", async ({
  page,
}) => {
  await open(page, "/sell");
  await page.keyboard.down("Alt");
  // Nothing to charge yet: «Cobrar» is off.
  await expect(letters(page)).toHaveText(["I", "H", "B", "S", "C", "G"], { useInnerText: true });
  await page.keyboard.up("Alt");
  await expect(letters(page)).toHaveCount(0);
});

test("RF-TE-23 RF-TE-13: the row goes out and comes back, and a held Alt + P charges once", async ({
  page,
}) => {
  await openSale(page);
  await finder(page).focus();
  await page.keyboard.press("Alt+x");
  await expect(rows(page)).toHaveCount(0);
  await pressAfter(page, 700, "Alt+z");
  await expect(rows(page)).toHaveCount(1);
  await expect(finder(page)).toBeFocused();
  await expect(finder(page)).toHaveValue("");
  await page.keyboard.down("Alt");
  for (let i = 0; i < 5; i += 1) await page.keyboard.down("p");
  await page.keyboard.up("p");
  await page.keyboard.up("Alt");
  // Held, it only asks; pressed again, it charges.
  await expect(chargeWindow(page)).toBeVisible();
  expect(await page.getByText(/^Cobrado ·/).count()).toBe(0);
  await pressAfter(page, 700, "Alt+p");
  await expect(page.getByText(/^Cobrado ·/)).toHaveCount(1);
  await pressAfter(page, 700, "Alt+z");
  await expect(page.getByText(/^Cobrado ·/)).toHaveCount(0);
});

test("RF-TE-25: with a window open the page's wait", async ({ page }) => {
  await openSale(page);
  await page.keyboard.press("Alt+o");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Alt+x");
  await page.keyboard.press("Alt+0");
  await page.keyboard.press("Escape");
  // The first one takes the cursor out of its box.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(rows(page)).toHaveCount(1);
});

test("RF-TE-20: Alt and a number goes to that tab; «Otras cosas» and the menu, with their keys", async ({
  page,
}) => {
  await open(page, "/count");
  await page.keyboard.press("Alt+3");
  await expect(page).toHaveURL(/\/orders$/);
  await pressAfter(page, 700, "Alt+0");
  await page.keyboard.press("v");
  await expect(page).toHaveURL(/\/sell$/);
});

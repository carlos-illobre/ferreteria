// RF-TE-13, RF-TE-23 (S11 NEW-1): quick work loses no key.
import { chargeWindow } from "./confirmCharge";
import { expect, test } from "@playwright/test";
import { addPriced, addToSale, lines, openKeyboard, pressAfter, refuseSaves } from "./shortcutsPage";

test("Alt + X and Alt + Z right after: the line is back", async ({ page }) => {
  await openKeyboard(page, "/sell");
  await addPriced(page);
  await page.keyboard.press("Alt+x");
  await pressAfter(page, 100, "Alt+z");
  await expect(page.getByText(/^Se sacó/)).toHaveCount(0);
  await expect(lines(page)).toHaveCount(1);
});

test("Alt + X three times at a normal pace takes three lines out", async ({ page }) => {
  await openKeyboard(page, "/sell");
  await addToSale(page, "silicona acetica", /Silicona acética/);
  await addToSale(page, "cinta aisladora", /Cinta aisladora/i);
  await addToSale(page, "llave ajustable", /Llave ajustable/i);
  await expect(lines(page)).toHaveCount(3);
  await page.keyboard.press("Alt+x");
  await pressAfter(page, 300, "Alt+x");
  await pressAfter(page, 300, "Alt+x");
  await expect(lines(page)).toHaveCount(0);
});

test("a price by hand and Alt + P as soon as it is written; charging and Alt + B for the next sale", async ({
  page,
}) => {
  await openKeyboard(page, "/sell");
  await addPriced(page);
  await refuseSaves(page);
  const finder = page.getByPlaceholder("Buscá un producto para sumarlo");
  await page.keyboard.press("Alt+o");
  await expect(page.getByRole("dialog").getByRole("textbox")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("900");
  await page.keyboard.press("Alt+p");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await pressAfter(page, 700, "Alt+p");
  await pressAfter(page, 700, "Alt+p");
  await expect(chargeWindow(page)).toHaveCount(0);
  await pressAfter(page, 100, "Alt+b");
  await page.keyboard.type("cinta");
  await expect(finder).toHaveValue("cinta");
});

test("from one tab to the next", async ({ page }) => {
  await openKeyboard(page, "/count");
  await page.keyboard.press("Alt+3");
  await pressAfter(page, 100, "Alt+4");
  await expect(page).toHaveURL(/\/invoices$/);
});

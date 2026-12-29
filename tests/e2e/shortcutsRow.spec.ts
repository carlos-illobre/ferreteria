// RF-TE-23 (S11 UI-3): which row a shortcut of a row is done on: the marked one, the one that has the cursor, the open
// one and, only from the search box or from nowhere, the last one added.
import { expect, type Page, test } from "@playwright/test";
import { addToSale, lines, openKeyboard, pressAfter, refuseSaves } from "./shortcutsPage";

const openSale = async (page: Page): Promise<void> => {
  await openKeyboard(page, "/sell");
  await addToSale(page, "silicona acetica", /Silicona acética/);
  await addToSale(page, "llave ajustable", /Llave ajustable/i);
  await expect(lines(page)).toHaveCount(2);
};

const silicona = (page: Page): ReturnType<typeof lines> => lines(page).filter({ hasText: "Silicona" });
const llave = (page: Page): ReturnType<typeof lines> => lines(page).filter({ hasText: "Llave" });

test("the marked line, also after going to its quantity", async ({ page }) => {
  await openSale(page);
  await page.keyboard.press("Alt+b");
  await page.keyboard.press("ArrowUp");
  await expect(silicona(page)).toHaveAttribute("data-marked", "");
  await pressAfter(page, 100, "Alt+n");
  await expect(silicona(page).getByRole("textbox", { name: "Cantidad" })).toBeFocused();
  await pressAfter(page, 100, "Alt+x");
  await expect(silicona(page)).toHaveCount(0);
  await expect(llave(page)).toHaveCount(1);
});

test("the line that has the cursor, for the price by hand", async ({ page }) => {
  await openSale(page);
  await silicona(page).locator('[data-shortcut="sell.manualPrice"]').focus();
  await page.keyboard.press("Alt+o");
  await expect(page.getByRole("dialog")).toContainText("Silicona");
});

test("the open line, with nothing marked", async ({ page }) => {
  await openSale(page);
  await silicona(page).click({ position: { x: 500, y: 8 } });
  await page.keyboard.press("Alt+x");
  await expect(silicona(page)).toHaveCount(0);
  await expect(llave(page)).toHaveCount(1);
});

test("from the search box, the last one added goes before the open one", async ({ page }) => {
  await openSale(page);
  await silicona(page).click({ position: { x: 500, y: 8 } });
  await addToSale(page, "llave ajustable", /Llave ajustable/i);
  await page.keyboard.press("Alt+x");
  await expect(llave(page)).toHaveCount(0);
  await expect(silicona(page)).toHaveCount(1);
});

test("one more of a product that was there is the last one added", async ({ page }) => {
  await openSale(page);
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("silicona acetica");
  await page
    .getByRole("option", { name: /Silicona acética/ })
    .first()
    .click();
  await expect(silicona(page).getByRole("textbox", { name: "Cantidad" })).toHaveValue("2");
  await page.keyboard.press("Alt+x");
  await expect(silicona(page)).toHaveCount(0);
  await expect(llave(page)).toHaveCount(1);
});

test("with the mark in the menu, none", async ({ page }) => {
  await openSale(page);
  await page.keyboard.press("Alt+0");
  await pressAfter(page, 100, "Alt+x");
  await expect(lines(page)).toHaveCount(2);
});

test("a draft order: the marked line, also after going to its quantity", async ({ page }) => {
  await openKeyboard(page, "/order/P-0043");
  await expect(lines(page)).not.toHaveCount(0);
  await refuseSaves(page);
  const first = await lines(page).first().innerText();
  await page.keyboard.press("Alt+b");
  await page.keyboard.press("ArrowUp");
  const marked = page.locator("tbody tr[data-marked]");
  const name = (await marked.innerText()).split("\n")[0] as string;
  expect(first).not.toContain(name);
  await pressAfter(page, 100, "Alt+n");
  await pressAfter(page, 100, "Alt+x");
  await expect(lines(page).filter({ hasText: name })).toHaveCount(0);
  await expect(lines(page).first()).toContainText(first.split("\n")[0] as string);
});

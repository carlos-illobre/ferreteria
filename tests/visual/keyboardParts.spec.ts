// RF-TE-05, RF-TE-10 (ADR-0058 §2): the arrows' mark on a board, in a calendar and in a list that drops down.
import { expect, type Page, test } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { shot } from "./shot";

test.beforeEach(() => test.skip(isPhone(), "Only the computer has the keyboard's mark"));

const openWithKeyboard = async (page: Page, path: string, ready: string): Promise<void> => {
  await open(page, path, { ready });
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
};

const marked = (page: Page) => page.locator("[data-marked]");

test("a card of the board", async ({ page }) => {
  await openWithKeyboard(page, "/orders", "Pedidos");
  // → goes over each card's own button too.
  for (const key of ["ArrowDown", "ArrowDown", ...Array<string>(4).fill("ArrowRight")])
    await page.keyboard.press(key);
  await expect(marked(page)).toContainText("P-0041");
  await shot(page, "keyboard-board");
});

test("a day of the calendar", async ({ page }) => {
  await openWithKeyboard(page, "/sales", "Ventas del día y caja");
  await page.getByRole("button", { name: "Ver otro día" }).focus();
  await page.keyboard.press("Enter");
  // The calendar puts the cursor on its day a moment after it opens.
  await expect(page.locator("[data-day]:focus")).toHaveCount(1);
  await expect(marked(page)).toHaveCount(1);
  await page.keyboard.press("ArrowUp");
  await expect(marked(page)).toHaveAccessibleName(/03\/12\/2026/);
  await shot(page, "keyboard-calendar");
});

test("a way to pay", async ({ page }) => {
  await openWithKeyboard(page, "/sell", "Lo que lleva");
  await page.getByRole("button", { name: /^Efectivo/ }).focus();
  await page.keyboard.press("Enter");
  await expect(marked(page)).toContainText("Efectivo");
  await page.keyboard.press("ArrowDown");
  await shot(page, "keyboard-pay");
});

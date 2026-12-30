// RF-TE-03, RF-TE-05, RF-TE-07 to RF-TE-11, CU-24: the arrows go over the boxes without the cursor; Enter or Tab goes into
// one, where the arrows are the text's; Esc or Tab comes out.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { button, go as goUntil, marked, press, write } from "./keyboardSteps";
import { go } from "./keyboardScreens";
import { scan, watchScans } from "./scanTyped";
import { finder, look } from "./sellSteps";

const chosen = (box: Locator): Promise<string> =>
  box.evaluate((one: HTMLInputElement) =>
    one.value.slice(one.selectionStart ?? undefined, one.selectionEnd ?? 0),
  );
const caret = (box: Locator): Promise<number | null> =>
  box.evaluate((one: HTMLTextAreaElement) => one.selectionStart);
const openForm = async (page: Page, name: string): Promise<Locator> => {
  await button(page, name).focus();
  await press(page, "Enter");
  const window = page.getByRole("dialog");
  await expect(window.locator("input:focus, textarea:focus")).toHaveCount(1);
  await look(page);
  return window;
};

test("a form: over its boxes with the arrows, in with Enter or Tab, out with Esc or Tab", async ({
  page,
}) => {
  await go(page, "/customers");
  const window = await openForm(page, "Agregar un cliente");
  const [first, second] = [window.getByRole("textbox").nth(0), window.getByRole("textbox").nth(1)];
  // It opens with the cursor in its first box, where the arrows are the text's.
  await expect(first).toBeFocused();
  await page.keyboard.type("Ana");
  await press(page, "ArrowLeft", "ArrowLeft");
  expect(await caret(first)).toBe(1);
  await press(page, "ArrowDown");
  await expect(marked(page)).toHaveCount(0);
  await expect(first).toBeFocused();
  // Out, with the mark on it; what is written goes nowhere.
  await press(page, "Escape");
  await expect(first).not.toBeFocused();
  await expect(first).toHaveAttribute("data-marked", "");
  await expect(page.locator("[data-keyboard-said]")).not.toBeEmpty();
  await write(page, "x");
  await expect(first).toHaveValue("Ana");
  // Over the next one and back.
  await press(page, "ArrowDown");
  await expect(first).not.toHaveAttribute("data-marked");
  await press(page, "ArrowUp");
  await expect(first).toHaveAttribute("data-marked", "");
  await press(page, "Enter");
  await expect(first).toBeFocused();
  expect(await chosen(first)).toBe("Ana");
  await expect(marked(page)).toHaveCount(0);
  await press(page, "Escape", "Tab");
  await expect(first).toBeFocused();
  await press(page, "Tab");
  await expect(second).toBeFocused();
  // After the last box, the main button; then round.
  await press(page, "Tab");
  await expect(window.getByRole("button", { name: "Guardar" })).toBeFocused();
  await press(page, "Tab");
  await expect(first).toBeFocused();
  await press(page, "Shift+Tab", "Shift+Tab");
  await expect(second).toBeFocused();
  await expect(marked(page)).toHaveCount(0);
  // The first Esc is the box's; the next one, the window's, which asks for what was typed.
  await press(page, "Escape");
  await expect(window.first()).toBeVisible();
  await expect(second).toHaveAttribute("data-marked", "");
});

test("a text of several lines keeps the four arrows", async ({ page }) => {
  await go(page, "/sell");
  const window = await openForm(page, "Reportar un error o una mejora");
  const text = window.locator("textarea");
  await text.focus();
  await press(page, "Escape");
  await expect(text).toHaveAttribute("data-marked", "");
  await press(page, "Enter");
  await expect(text).toBeFocused();
  await page.keyboard.type("Uno");
  await press(page, "Enter");
  await page.keyboard.type("Dos");
  await press(page, "ArrowUp");
  expect(await caret(text)).toBe(3);
  await expect(marked(page)).toHaveCount(0);
});

test("out of the search box of Vender, what a barcode reader types goes back to it", async ({ page }) => {
  await watchScans(page);
  await go(page, "/sell");
  await expect(finder(page)).toBeFocused();
  await press(page, "Escape");
  await expect(finder(page)).toHaveAttribute("data-marked", "");
  await scan(page, "0000000000000");
  await expect(finder(page)).toBeFocused();
  await expect(finder(page)).toHaveValue("0000000000000");
  await expect(marked(page)).toHaveCount(0);
});

test("← and → in a search box are the text's; out of it, they go to the tabs", async ({ page }) => {
  await go(page, "/catalog");
  const search = page.getByPlaceholder("Buscá por nombre, marca o código");
  await expect(search).toBeFocused();
  // With nothing written there is no text to go through.
  await press(page, "ArrowLeft");
  await expect(marked(page)).toHaveCount(1);
  await write(page, "cinta");
  await press(page, "ArrowLeft");
  expect(await caret(search)).toBe(4);
  await expect(marked(page)).toHaveCount(0);
  await press(page, "Escape");
  await goUntil(page, "ArrowUp", "Productos");
  await expect(search).not.toBeFocused();
});

test("RF-VE-15: Tab does not get to a button that takes stock away until something is written", async ({
  page,
}) => {
  await go(page, "/count");
  const window = await openForm(page, "Dar de baja unidades");
  for (let presses = 0; presses < 4; presses += 1) {
    await press(page, "Tab");
    await expect(window.getByRole("button", { name: "Dar de baja" })).not.toBeFocused();
    await expect(window.locator("input:focus")).toHaveCount(1);
  }
});

test("Esc closes the calendar of a date box first, and then takes the cursor out of it", async ({ page }) => {
  await go(page, "/expenses");
  const window = await openForm(page, "Anotar un costo fijo");
  const date = window.locator("[aria-haspopup=dialog]").first();
  await date.click();
  await expect(date).toHaveAttribute("aria-expanded", "true");
  await press(page, "Escape");
  await expect(date).toHaveAttribute("aria-expanded", "false");
  await expect(date).toBeFocused();
  await press(page, "Escape");
  await expect(date).not.toBeFocused();
  await expect(date).toHaveAttribute("data-marked", "");
  await expect(window.first()).toBeVisible();
});

// RF-TE-05, RF-TE-10, RF-TE-16 (ADR-0058 §2): the arrows on a board, in a calendar and in a list that drops down, and what
// already used the keys: Inventario and the drawing of Procesos.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { create, element } from "./processesSteps";
import { signedIn } from "./signedIn";

// A list that closed plays its way out for a moment, inert: its mark is no longer one.
const marked = (page: Page): Locator => page.locator("[data-marked]:not([inert] *)");
const openWithKeyboard = async (page: Page, path: string): Promise<void> => {
  await signedIn(page, path);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
};

test("a day chosen with the arrows, from a button reached with the keyboard", async ({ page }) => {
  await openWithKeyboard(page, "/sales");
  await page.getByRole("button", { name: "Ver otro día" }).focus();
  await page.keyboard.press("Enter");
  await expect(marked(page)).toHaveCount(1);
  const chosen = await marked(page).getAttribute("data-day");
  await page.keyboard.press("ArrowLeft");
  await expect(marked(page)).not.toHaveAttribute("data-day", chosen ?? "");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-day]")).toHaveCount(0);
});

test("a way to pay chosen with the arrows; Esc closes the list and the cursor comes back", async ({
  page,
}) => {
  await openWithKeyboard(page, "/sell");
  const pick = page.locator('[aria-haspopup="listbox"]').filter({ hasText: "Efectivo" });
  await pick.focus();
  await page.keyboard.press("Enter");
  await expect(marked(page)).toContainText("Efectivo");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("radiogroup", { name: "Medio de pago" })).toHaveCount(0);
  await expect(pick).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(marked(page)).toContainText("Efectivo");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator('[aria-haspopup="listbox"]')).toContainText("Mercado Pago");
});

test("a card of the board, opened with Enter", async ({ page }) => {
  await openWithKeyboard(page, "/orders");
  await page.getByText("Tablero", { exact: true }).click();
  await page.locator("[data-card]").first().waitFor();
  await page.keyboard.press("ArrowDown");
  const first = await marked(page).getAttribute("data-card");
  // → goes over the card's own button and on to the next column.
  await page.keyboard.press("ArrowRight");
  if (!(await marked(page).getAttribute("data-card"))) await page.keyboard.press("ArrowRight");
  await expect(marked(page)).toHaveAttribute("data-card", /^P-/);
  expect(first).not.toMatch(/^P-/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/order\/./);
});

test("in Inventario the numbers write the count, and Enter with a row marked does not save it", async ({
  page,
}) => {
  await openWithKeyboard(page, "/count");
  await page.getByText("Contados hoy").waitFor();
  // The screen opens with the cursor in its search box, where a number is text.
  await page.getByRole("button", { name: "Borrar", exact: true }).focus();
  await page.keyboard.press("7");
  await expect(page.getByText("7un.", { exact: true })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(marked(page)).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Deshacer" })).toHaveCount(0);
});

test("the drawing keeps its keys, and Esc comes out of it", async ({ page }) => {
  // A name is not taken twice: repeated, each time has its own.
  await create(page, `Con Esc ${test.info().repeatEachIndex}`);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  const start = element(page, /^Evento de inicio/).first();
  await start.focus();
  await page.keyboard.press("ArrowDown");
  await expect(marked(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-own-keys] :focus")).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(marked(page)).toHaveCount(1);
});

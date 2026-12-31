// RF-TE-11, RF-TE-18, RF-TE-19 (ADR-0058 §4): the approved look of the arrows' mark, the menu's letters and «Otras cosas».
// Only the computer has them (RF-TE-01).
import { expect, type Page, test } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type OpenOptions } from "./open";
import { shot } from "./shot";

test.beforeEach(() => test.skip(isPhone(), "Only the computer has the keyboard's mark"));

const openWithKeyboard = async (page: Page, path: string, options: OpenOptions): Promise<void> => {
  await open(page, path, options);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
};

const press = async (page: Page, ...keys: string[]): Promise<void> => {
  for (const key of keys) await page.keyboard.press(key);
};

for (const mode of ["light", "dark"] as const) {
  test(`a row of Vender, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/sell", { mode, ready: "Lo que lleva" });
    await press(page, "ArrowDown", "ArrowDown");
    await shot(page, "keyboard-sell");
  });

  test(`a customer, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/customers", { mode, ready: "Herrería Hermanos Gómez" });
    await press(page, "ArrowDown", "ArrowDown", "ArrowDown");
    await shot(page, "keyboard-customers");
  });

  test(`a tab, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/orders", { mode, ready: "Pedidos" });
    await press(page, "ArrowRight");
    await shot(page, "keyboard-tabs");
  });

  test(`a tab inside a screen, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/customer/la", { mode, ready: "Pagos" });
    await press(page, "ArrowRight", "ArrowRight");
    await expect(page.locator("[data-marked]")).toHaveText("Pagos");
    await shot(page, "keyboard-tabs-inside");
  });

  test(`the menu with its letters, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/sell", { mode, ready: "Lo que lleva" });
    await press(page, "Alt+0", "ArrowDown");
    await expect(page.locator("[data-marked]")).toHaveAccessibleName("Listas de precios");
    await shot(page, "keyboard-menu");
  });

  test(`«Otras cosas» in Vender, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/sell", { mode, ready: "Lo que lleva" });
    await press(page, "ArrowDown", "ArrowDown", "Alt+.");
    await page.getByRole("menu", { name: "Otras cosas" }).waitFor();
    await shot(page, "keyboard-more-sell");
  });

  test(`«Otras cosas» of a person, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/users", { mode, ready: "Quién puede entrar" });
    // Out of «Correo», where the cursor starts, and down to the second person.
    await press(page, "Escape");
    const person = page.locator("[data-marked]").filter({ hasText: "usuario2@ejemplo.com" });
    for (let presses = 0; presses < 8 && !(await person.count()); presses += 1)
      await press(page, "ArrowDown");
    await press(page, "Alt+.");
    await page.getByRole("menu", { name: "Otras cosas" }).waitFor();
    await shot(page, "keyboard-more-admin");
  });
}

// RF-TE-22: the letters over their buttons, while Alt is held.
for (const mode of ["light", "dark"] as const) {
  test(`the letters of Vender, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/sell", { mode, ready: "Lo que lleva" });
    await press(page, "ArrowDown", "ArrowDown");
    await page.keyboard.down("Alt");
    await expect(page.locator("[data-shortcut-letter]")).toHaveCount(10);
    await shot(page, "keyboard-letters-sell");
  });

  test(`the letters of Inventario, ${mode}`, async ({ page }) => {
    await openWithKeyboard(page, "/count", { mode, ready: "¿Cuántos hay?" });
    await page.keyboard.down("Alt");
    await expect(page.locator("[data-shortcut-letter]")).toHaveCount(10);
    await shot(page, "keyboard-letters-count");
  });
}

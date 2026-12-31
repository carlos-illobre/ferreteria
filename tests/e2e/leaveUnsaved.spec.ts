// RF-GE-13: leaving a screen of Administración with unsaved changes asks once, whichever way out; «Volver» keeps what was
// written, and «Descartar» goes where the person was going.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { pressSection } from "./paramSections";
import { signedIn } from "./signedIn";

const question = (page: Page): Locator => page.getByRole("dialog", { name: "¿Descartar los cambios?" });
const field = (page: Page): Locator => page.getByLabel("Primero", { exact: true });
const tab = (page: Page, name: string): Promise<void> => page.getByRole("tab", { name, exact: true }).click();
const answer = (page: Page, name: "Volver" | "Descartar"): Promise<void> =>
  question(page).getByRole("button", { name }).click();

// From Roles to Parámetros, by its tab, and something typed there.
const write = async (page: Page): Promise<void> => {
  await signedIn(page, "/roles");
  await tab(page, "Parámetros");
  await pressSection(page, "Precios");
  await field(page).fill("351");
};

const staysThenGoes = async (page: Page, leave: () => Promise<unknown>, to: RegExp): Promise<void> => {
  await leave();
  await expect(question(page)).toHaveCount(1);
  await answer(page, "Volver");
  await expect(question(page)).toBeHidden();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(field(page)).toHaveValue("351");
  await leave();
  await answer(page, "Descartar");
  await expect(page).toHaveURL(to);
  await expect(question(page)).toBeHidden();
};

test("RF-GE-13: por otra pestaña", async ({ page }) => {
  await write(page);
  await staysThenGoes(page, () => tab(page, "Roles"), /\/roles$/);
  // What was discarded is not asked about again.
  await tab(page, "Parámetros");
  await expect(field(page)).not.toHaveValue("351");
  await tab(page, "Roles");
  await expect(page).toHaveURL(/\/roles$/);
});

test("RF-GE-13: por el menú y por un enlace de la pantalla", async ({ page }) => {
  await write(page);
  const menu = page.getByRole("navigation", { name: "Menú" });
  await pressSection(page, "Datos públicos");
  await page.getByRole("button", { name: "Claves de servicios", exact: true }).click();
  await answer(page, "Volver");
  await staysThenGoes(page, () => menu.getByRole("button", { name: "Clientes" }).click(), /\/customers$/);
});

test("RF-GE-13: por un atajo del teclado", async ({ page }) => {
  await write(page);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  // A shortcut right after another window is ignored for a moment (RF-TE-14).
  const leave = async (): Promise<void> => {
    await page.waitForTimeout(700);
    // Roles is the fifth tab, after Anomalías.
    await page.keyboard.press("Alt+5");
  };
  await staysThenGoes(page, leave, /\/roles$/);
});

test("RF-GE-13: por el botón de atrás del navegador", async ({ page }) => {
  await write(page);
  const back = (): Promise<void> => page.evaluate(() => history.back());
  await staysThenGoes(page, back, /\/roles$/);
  await page.evaluate(() => history.forward());
  await expect(page).toHaveURL(/\/admin$/);
  await expect(question(page)).toHaveCount(0);
});

test("RF-GE-13: atrás dos veces pregunta una sola vez, y sin cambios no pregunta", async ({ page }) => {
  await write(page);
  await page.evaluate(() => history.back());
  await expect(question(page)).toHaveCount(1);
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/\/admin$/);
  await expect(question(page)).toHaveCount(1);
  await answer(page, "Volver");
  await page.getByRole("button", { name: "Descartar", exact: true }).click();
  await answer(page, "Descartar");
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/\/roles$/);
  await expect(question(page)).toHaveCount(0);
});

test("RF-GE-13: «Salir» pregunta antes de cerrar la sesión", async ({ page }) => {
  await write(page);
  const leave = async (): Promise<void> => {
    await page.locator('button[aria-haspopup="menu"][data-tip]').first().click();
    await page.getByRole("menuitem", { name: "Salir" }).click();
  };
  await leave();
  await answer(page, "Volver");
  await expect(field(page)).toHaveValue("351");
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-GE-13: un rol abierto, con el botón de atrás", async ({ page }) => {
    await signedIn(page, "/admin");
    await tab(page, "Roles");
    await page.getByRole("button", { name: /^Mostrador/ }).click();
    const about = page.getByLabel(/^Descripción/);
    await about.fill("Texto de prueba");
    await page.evaluate(() => history.back());
    await answer(page, "Volver");
    await expect(about).toHaveValue("Texto de prueba");
    await page.evaluate(() => history.back());
    await answer(page, "Descartar");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

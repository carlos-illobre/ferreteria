// RF-GE-13: throwing away what was not saved asks first, with the cursor on the way back; with nothing to lose, not.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { pressSection } from "./paramSections";
import { signedIn } from "./signedIn";

const question = (page: Page): Locator => page.getByRole("dialog", { name: "¿Descartar los cambios?" });

// Esc and «Volver» keep what was typed; «Descartar» does not.
const asksFirst = async (page: Page, press: () => Promise<void>): Promise<void> => {
  const asking = question(page);
  await press();
  await expect(asking.getByRole("button", { name: "Volver" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(asking).toBeHidden();
  await press();
  await asking.getByRole("button", { name: "Volver" }).click();
  await expect(asking).toBeHidden();
};

const devices = [
  { where: "la compu", viewport: { width: 1366, height: 768 }, discard: "Descartar" },
  { where: "el celular", viewport: { width: 390, height: 844 }, discard: "Descartar los cambios" },
];

for (const { where, viewport, discard } of devices)
  test.describe(`en ${where}`, () => {
    test.use({ viewport });

    test("RF-GE-13: «Descartar» en Administración pregunta antes", async ({ page }) => {
      await signedIn(page, "/admin");
      await pressSection(page, "Precios");
      const field = page.getByLabel("Primero", { exact: true });
      const before = await field.inputValue();
      await field.fill("350");
      const press = (): Promise<void> => page.getByRole("button", { name: discard, exact: true }).click();
      await asksFirst(page, press);
      await expect(field).toHaveValue("350");
      await press();
      await question(page).getByRole("button", { name: "Descartar" }).click();
      await expect(field).toHaveValue(before);
    });

    test("RF-GE-13: «Cancelar» en un rol nuevo pregunta solo si hay algo escrito", async ({ page }) => {
      await signedIn(page, "/roles");
      const start = page.getByRole("button", { name: "Nuevo rol" });
      const create = page.getByRole("button", { name: "Crear el rol" });
      const cancel = (): Promise<void> => page.getByRole("button", { name: "Cancelar" }).click();
      await start.click();
      await cancel();
      await expect(question(page)).toBeHidden();
      await expect(create).toBeHidden();
      await start.click();
      const name = page.getByLabel("Nombre", { exact: true });
      await name.fill("Rol de prueba");
      await asksFirst(page, cancel);
      await expect(name).toHaveValue("Rol de prueba");
      await cancel();
      await question(page).getByRole("button", { name: "Descartar" }).click();
      await expect(create).toBeHidden();
    });

    test("RF-GE-13: ir a otro rol o volver a la lista con cambios pregunta antes", async ({ page }) => {
      await signedIn(page, "/roles");
      await page.getByRole("button", { name: /^Mostrador/ }).click();
      const about = page.getByLabel(/^Descripción/);
      const before = await about.inputValue();
      await about.fill("Texto de prueba");
      const isPhone = viewport.width < 900;
      const leave = (): Promise<void> =>
        page.getByRole("button", { name: isPhone ? "Roles" : /^Administrador/, exact: true }).click();
      await asksFirst(page, leave);
      await expect(about).toHaveValue("Texto de prueba");
      await leave();
      await question(page).getByRole("button", { name: "Descartar" }).click();
      await expect(about).toBeHidden();
      await page.getByRole("button", { name: /^Mostrador/ }).click();
      await expect(about).toHaveValue(before);
    });

    test("RF-GE-13: «Descartar» en un rol pregunta antes", async ({ page }) => {
      await signedIn(page, "/roles");
      await page.getByRole("button", { name: /^Mostrador/ }).click();
      const about = page.getByLabel(/^Descripción/);
      const before = await about.inputValue();
      await about.fill("Texto de prueba");
      const press = (): Promise<void> => page.getByRole("button", { name: discard, exact: true }).click();
      await asksFirst(page, press);
      await expect(about).toHaveValue("Texto de prueba");
      await press();
      await question(page).getByRole("button", { name: "Descartar" }).click();
      await expect(about).toHaveValue(before);
    });
  });

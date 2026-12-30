// CU-19 RF-US-36: in Roles, who has a role, giving it to someone and taking it away, against the real backend. The role is
// made for the test and deleted at the end.
import { expect, test, type Locator, type Page, type Response } from "@playwright/test";
import { marked, markRow, press } from "./keyboardSteps";
import { signedIn } from "./signedIn";

const PERSON = "usuario2@ejemplo.com";

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path) && response.ok());

const holders = (page: Page): Locator => page.getByRole("region", { name: "Quiénes lo tienen" });

const makeRole = async (page: Page, name: string): Promise<void> => {
  await signedIn(page, "/roles");
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByRole("checkbox", { name: /^\s*Costos fijos/ }).click();
  const isCreated = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await isCreated;
};

const deleteRole = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: /^Borrar/ }).click();
  const isDeleted = answered(page, "/api/roles/delete");
  await page
    .getByRole("dialog", { name: /^Borrar el rol/ })
    .getByRole("button", { name: "Borrar el rol" })
    .click();
  await isDeleted;
};

for (const [where, viewport] of [
  ["la compu", { width: 1366, height: 768 }],
  ["el celular", { width: 390, height: 844 }],
] as const) {
  test.describe(where, () => {
    test.use({ viewport });

    test(`RF-US-36: en ${where}, dar un rol desde Roles y quitarlo, que pregunta antes`, async ({ page }) => {
      const name = `Turno de ${where}`;
      await makeRole(page, name);
      await expect(holders(page)).toContainText("Nadie tiene este rol todavía.");

      const given = answered(page, "/api/admin/giveRole");
      await holders(page).getByRole("button", { name: "Dárselo a alguien" }).click();
      await page
        .getByRole("dialog", { name: `Dar el rol «${name}»` })
        .getByRole("button", { name: new RegExp(PERSON) })
        .click();
      expect(await (await given).json()).toMatchObject({ roles: expect.any(Array) });
      await expect(page.getByText(`Se le dio «${name}» a ${PERSON}`)).toBeVisible();

      await page.reload();
      await page.getByRole("button", { name: new RegExp(`^${name}.*1 persona`, "s") }).click();
      const row = holders(page).getByRole("button", { name: new RegExp(PERSON) });
      await row.click();
      const ask = page.getByRole("dialog", { name: "¿Quitarle el rol?" });
      await expect(ask).toContainText(`${PERSON} deja de tener el rol ${name}.`);
      await expect(ask.getByRole("button", { name: "Volver" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(row).toBeVisible();

      await row.click();
      const taken = answered(page, "/api/admin/takeRole");
      await ask.getByRole("button", { name: "Quitar el rol" }).click();
      await taken;
      await expect(holders(page)).toContainText("Nadie tiene este rol todavía.");
      await deleteRole(page);
    });
  });
}

test("RF-US-36 RF-US-29: dar Administrador pide confirmar; cancelado, no se lo da", async ({ page }) => {
  await signedIn(page, "/roles");
  await page.getByRole("button", { name: /^Administrador/ }).click();
  await holders(page).getByRole("button", { name: "Dárselo a alguien" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: new RegExp(PERSON) })
    .click();
  const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });
  await expect(gate).toBeVisible();
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByText("No se hizo el cambio")).toBeVisible();
  await expect(holders(page)).not.toContainText(PERSON);
});

test("RF-US-36: con cambios sin guardar no se da ni se quita", async ({ page }) => {
  await signedIn(page, "/roles");
  await page.getByRole("button", { name: /^Mostrador/ }).click();
  await page.getByLabel("Descripción").fill("Sin guardar");
  await expect(holders(page)).toContainText("Guardá o descartá los cambios del rol");
  await expect(holders(page).getByRole("button")).toHaveCount(0);
});

test("RF-US-36 RF-TE-06: con las flechas se llega a «Dárselo a alguien» y a cada persona, y Enter lo abre", async ({
  page,
}) => {
  await signedIn(page, "/roles");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await page.getByRole("button", { name: /^Mostrador/ }).click();
  await markRow(page, "Dárselo a alguien");
  await press(page, "Enter");
  await expect(page.getByRole("dialog", { name: "Dar el rol «Mostrador»" })).toBeVisible();
  await press(page, "Escape");
  await expect(marked(page)).toContainText("Dárselo a alguien");
  await page.getByRole("button", { name: /^Administrador/ }).click();
  await markRow(page, /@ejemplo\.com/);
  await press(page, "Enter");
  await expect(page.getByRole("dialog", { name: /^¿Quitar/ })).toBeVisible();
});

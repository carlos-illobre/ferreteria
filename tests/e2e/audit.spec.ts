// CU-21 RF-AU-01 RF-AU-19: an action appears in Actividad against the real backend, with who did it, and opened it
// says why; on the computer and on the phone.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

// A role made in Roles: an action of the invented user, recorded.
const makeRole = async (page: Page, name: string): Promise<void> => {
  await signedIn(page, "/roles");
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByRole("checkbox", { name: /^\s*Caja/ }).click();
  const isCreated = page.waitForResponse(
    (response) => response.url().endsWith("/api/roles/save") && response.ok(),
  );
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await isCreated;
};

test("RF-AU-19: una acción aparece en Actividad, con quién y por qué", async ({ page }) => {
  await makeRole(page, "Rol de Actividad");
  await page.goto("/audit");
  await page.getByRole("button", { name: /^Guardó el rol Rol de Actividad/ }).click();
  await expect(page.getByRole("complementary").getByText("usuario1@ejemplo.com")).toBeVisible();
  await expect(page.getByText(/Con el permiso «Roles»/)).toBeVisible();
});

test.describe("en el celular", () => {
  test("RF-AU-19: una acción aparece en Actividad y se abre en su página", async ({ page }) => {
    await makeRole(page, "Rol del celular");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/audit");
    await page.getByText("Guardó el rol Rol del celular", { exact: true }).click();
    await expect(page.getByText("Qué se hizo", { exact: true })).toBeVisible();
    await expect(page.getByText(/Con el permiso «Roles»/)).toBeVisible();
  });
});

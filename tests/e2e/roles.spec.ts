// CU-19 RF-US-16 RF-US-18: Roles and the roles of each person against the real backend: a role made in Roles is
// given to someone in Administración, and both are still so after reloading.
import { expect, test, type Page, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path) && response.ok());

test("CU-19: crear un rol y dárselo a alguien", async ({ page }) => {
  await signedIn(page, "/roles");
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Cajero de prueba");
  await page.getByRole("checkbox", { name: /^\s*Caja/ }).click();
  const isCreated = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await isCreated;
  await page.reload();
  await expect(page.getByRole("button", { name: /^Cajero de prueba/ })).toBeVisible();

  await page.goto("/admin");
  // The row of the second invented user: the innermost block with its email and the key.
  const key = page.getByRole("button", { name: "Cambiar los roles" });
  const row = page.locator("div").filter({ hasText: "usuario2@ejemplo.com" }).filter({ has: key }).last();
  await row.getByRole("button", { name: "Cambiar los roles" }).click();
  await page.getByRole("checkbox", { name: /^\s*Cajero de prueba/ }).click();
  const isGiven = answered(page, "/api/admin/giveRole");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await isGiven;
  await page.reload();
  await expect(row).toContainText("Cajero de prueba");
});

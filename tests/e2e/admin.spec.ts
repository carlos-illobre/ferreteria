// RF-CF-02, RF-US-01, RF-US-11, CU-02: Administración against the real backend: a parameter saved for everyone and
// an account authorized and removed, still so after reloading.
import { expect, test, type Page, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

const saved = (page: Page, action: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/admin/${action}`) && response.ok());

test("RF-CF-02: un parámetro guardado sigue ahí al volver a entrar", async ({ page }) => {
  await signedIn(page, "/admin");
  await page.getByRole("radio", { name: "Compras" }).click();
  await page.getByLabel("Pedido atrasado después de", { exact: true }).fill("4");
  const isSaved = saved(page, "params");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isSaved;
  await page.reload();
  await page.getByRole("radio", { name: "Compras" }).click();
  await expect(page.getByLabel("Pedido atrasado después de", { exact: true })).toHaveValue("4");
});

test("RF-US-01: autorizar y quitar un correo; el propio no se puede quitar", async ({ page }) => {
  await signedIn(page, "/admin");
  const email = "nuevo@ejemplo.com";
  await page.getByLabel("Correo", { exact: true }).fill(email);
  const isAdded = saved(page, "addUser");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await isAdded;
  await page.reload();
  // The newest account is the last one.
  await expect(page.getByText(email)).toBeVisible();
  const isRemoved = saved(page, "removeUser");
  await page.getByRole("button", { name: "Quitar el acceso" }).last().click();
  await isRemoved;
  await page.reload();
  // In the screen: the menu shows the signed-in user's own email too.
  await expect(page.locator("section").getByText("usuario1@ejemplo.com")).toBeVisible();
  await expect(page.getByText(email)).toBeHidden();
  await expect(page.getByRole("button", { name: "No podés quitar tu propio acceso" })).toBeDisabled();
});

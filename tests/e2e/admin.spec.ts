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
  await expect(page.getByText(email)).toBeVisible();
  // Its row, the innermost block with the email and the button: CONTACT_EMAIL's account (the anchor, RF-US-21)
  // is authorized at start with the same fixed clock, so the order of the two newest is not known.
  const remove = page.getByRole("button", { name: "Quitar el acceso" });
  const row = page.locator("div").filter({ hasText: email }).filter({ has: remove }).last();
  const isRemoved = saved(page, "removeUser");
  await row.getByRole("button", { name: "Quitar el acceso" }).click();
  await isRemoved;
  await page.reload();
  // The own row, the innermost block holding the button that can't be used: the side menu shows the same
  // email (who is signed in), so a search on the whole page would find it there before the list arrives.
  const keep = page.getByRole("button", { name: "No podés quitar tu propio acceso" });
  const ownRow = page.locator("div").filter({ has: keep }).last();
  await expect(ownRow).toContainText("usuario1@ejemplo.com");
  await expect(keep).toBeDisabled();
  await expect(page.getByText(email)).toBeHidden();
});

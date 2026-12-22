// RF-CF-02, RF-US-01, RF-US-11, CU-02: Administración against the real backend: a parameter saved for everyone and
// the shop's hours (RF-CF-04) and an account authorized and removed, still so after reloading; and the notice by permission of the start (RF-US-21).
import { expect, test, type Page, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

const saved = (page: Page, action: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/admin/${action}`) && response.ok());

test("RF-US-21 ADR-0047 §9: el SuperAdministrador ve el aviso del arranque arriba de quién puede entrar", async ({
  page,
}) => {
  await signedIn(page, "/admin");
  await expect(
    page.getByText(
      "Al arrancar, el sistema le dio SuperAdministrador a la cuenta del dueño. Si no lo esperabas, revisá esta lista.",
    ),
  ).toBeVisible();
});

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

test("RF-CF-04: el horario del local guardado sigue ahí al volver a entrar", async ({ page }) => {
  await signedIn(page, "/admin");
  await page.getByRole("radio", { name: "Horario del local" }).click();
  await page.getByRole("switch", { name: "Abre el sábado" }).click();
  const saturday = page.getByText("Sábado", { exact: true }).locator("..");
  for (let tap = 0; tap < 8; tap++) await saturday.getByRole("button", { name: "Menos" }).last().click();
  const isSaved = saved(page, "shopHours");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isSaved;
  await page.reload();
  await page.getByRole("radio", { name: "Horario del local" }).click();
  await expect(page.getByLabel("Cierra el sábado", { exact: true })).toHaveValue("13:00");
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
  // Its row, the innermost block with the email and the button: the list's order is not part of the test.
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

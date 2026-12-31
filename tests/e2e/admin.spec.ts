// RF-CF-02, RF-US-01, RF-US-11, CU-02: Parámetros, Horario del local and Usuarios against the real backend: a parameter saved for everyone and
// the shop's hours (RF-CF-04), «Datos públicos» that Privacidad shows (RF-CF-16) and an account authorized and removed, still so after reloading; and the notice by permission of the start (RF-US-21).
import { expect, test, type Page, type Response } from "@playwright/test";
import { pressSection } from "./paramSections";
import { signedIn } from "./signedIn";

const saved = (page: Page, action: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/admin/${action}`) && response.ok());

test("RF-US-21 ADR-0047 §9: el SuperAdministrador ve el aviso del arranque arriba de quién puede entrar", async ({
  page,
}) => {
  await signedIn(page, "/users");
  await expect(
    page.getByText(
      "Al arrancar, el sistema le dio SuperAdministrador a la cuenta que se eligió al instalar Ferrebress. Si no lo esperabas, revisá esta lista.",
    ),
  ).toBeVisible();
});

test("RF-CF-02: un parámetro guardado sigue ahí al volver a entrar", async ({ page }) => {
  await signedIn(page, "/admin");
  await pressSection(page, "Compras");
  await page.getByLabel("Pedido atrasado después de", { exact: true }).fill("4");
  const isSaved = saved(page, "params");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isSaved;
  await page.reload();
  await pressSection(page, "Compras");
  await expect(page.getByLabel("Pedido atrasado después de", { exact: true })).toHaveValue("4");
});

test("RF-CF-04: el horario del local guardado sigue ahí al volver a entrar", async ({ page }) => {
  await signedIn(page, "/shop-hours");
  await page.getByRole("switch", { name: "Abre el sábado" }).click();
  const saturday = page.getByText("Sábado", { exact: true }).locator("..");
  for (let tap = 0; tap < 8; tap++) await saturday.getByRole("button", { name: "Menos" }).last().click();
  const isSaved = saved(page, "shopHours");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isSaved;
  await page.reload();
  await expect(page.getByLabel("Cierra el sábado", { exact: true })).toHaveValue("13:00");
});

test("RF-GE-14 RF-GE-13: un valor inválido dice cuál es y dónde, y «Guardar» lleva a él; irse pregunta antes", async ({
  page,
}) => {
  await signedIn(page, "/admin");
  const save = page.getByRole("button", { name: "Guardar cambios" });
  await expect(save).toBeDisabled();
  await expect(page.getByText("Sin cambios", { exact: true })).toBeVisible();
  const late = page.getByLabel("Pedido atrasado después de", { exact: true });
  await pressSection(page, "Compras");
  await late.fill("-4");
  await pressSection(page, "Precios");
  await page.getByLabel("Primero", { exact: true }).fill("310");
  await expect(page.getByText("2 cambios sin guardar")).toBeVisible();
  let isSent = false;
  page.on("request", (request) => (isSent ||= request.url().endsWith("/api/admin/params")));
  await save.click();
  await expect(page.getByText("Revisá «Pedido atrasado después de» (Compras).")).toBeVisible();
  await expect(late).toBeFocused();
  await expect(late).toBeInViewport();
  expect(isSent).toBe(false);
  await page.getByRole("tab", { name: "Horario del local" }).click();
  const question = page.getByRole("dialog", { name: "¿Descartar los cambios?" });
  await question.getByRole("button", { name: "Descartar" }).click();
  await expect(page).toHaveURL(/\/shop-hours$/);
});

test("RF-US-01: autorizar y quitar un correo; el propio no se puede quitar", async ({ page }) => {
  await signedIn(page, "/users");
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
  await page
    .getByRole("dialog", { name: "¿Quitar el acceso?" })
    .getByRole("button", { name: "Quitar el acceso" })
    .click();
  await isRemoved;
  await page.reload();
  // The own row, the innermost block holding the button that can't be used: the side menu shows the same
  // email (who is signed in), so a search on the whole page would find it there before the list arrives.
  const keep = page.locator('[aria-description="No podés quitar tu propio acceso."]');
  const ownRow = page.locator("div").filter({ has: keep }).last();
  await expect(ownRow).toContainText("usuario1@ejemplo.com");
  await expect(keep).toBeDisabled();
  await expect(keep).toHaveAccessibleName("Quitar el acceso");
  await expect(page.getByText(email)).toBeHidden();
});

test("RF-CF-16 RF-US-13 ADR-0049 §4: el correo de «Datos públicos» se guarda y Privacidad lo muestra", async ({
  page,
}) => {
  // The env's CONTACT_EMAIL was copied at start.
  await signedIn(page, "/admin");
  await pressSection(page, "Datos públicos");
  const email = page.getByLabel("Correo de Privacidad", { exact: true });
  await expect(email).toHaveValue("consultas@ejemplo.com");
  await email.fill("privacidad@ejemplo.com");
  // S3 SRV-2: the GitHub project of the requests is not here, but in Claves de servicios.
  await expect(page.getByLabel("Proyecto de GitHub de los pedidos", { exact: true })).toHaveCount(0);
  const isSaved = saved(page, "publicData");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isSaved;
  await page.goto("/privacidad");
  await expect(page.getByRole("link", { name: "privacidad@ejemplo.com" })).toBeVisible();
  // Back as it was, for Privacidad's own tests.
  await page.goto("/admin");
  await pressSection(page, "Datos públicos");
  await page.getByLabel("Correo de Privacidad", { exact: true }).fill("consultas@ejemplo.com");
  const isBack = saved(page, "publicData");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isBack;
});

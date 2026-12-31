// CU-01 (/admin): who may sign in: adding an address and taking an access away.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { shot } from "./shot";

const openAdmin = (page: Page): Promise<void> => open(page, "/users", { ready: "Quién puede entrar" });

// RF-US-34: the whole address that will be authorized, and the advice for a mistyped domain.
test("email mistyped", async ({ page }) => {
  await openAdmin(page);
  if (isPhone()) await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await page.getByPlaceholder("correo").fill("usuario.de.prueba.con.un.nombre.bastante.largo@gmial.com");
  await page.getByRole("button", { name: /^¿Quisiste decir/ }).waitFor();
  await shot(page, "admin-email-advice");
});

// RF-US-35: taking someone's access away asks first.
test("remove an account", async ({ page }) => {
  await openAdmin(page);
  // Not the first one, one's own: it is off and says why.
  await page.getByRole("button", { name: "Quitar el acceso", disabled: false }).first().click();
  await page.getByRole("dialog", { name: "¿Quitar el acceso?" }).waitFor();
  await shot(page, "admin-remove-user");
});

// RF-GE-13: the question before throwing away what was not saved, in Administración.
import { test } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { shot } from "./shot";

test("discard asks first", async ({ page }) => {
  await open(page, "/admin", { ready: "Copias de seguridad" });
  await page.locator("summary", { hasText: "Precios" }).click();
  await page.getByLabel("Primero", { exact: true }).fill("350");
  const name = isPhone() ? "Descartar los cambios" : "Descartar";
  await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("dialog", { name: "¿Descartar los cambios?" }).waitFor();
  await shot(page, "discard-changes");
});

// CU-08 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-12: a product's own screen against the real backend: where it is and its
// minimum, and units written off with a reason written for «Otro», still so after reloading.
import { expect, test, type Page, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

// The wrench of the common invented data (db/seed/commonIds.ts): 3 counted, at Pasillo 2 (db/seed/product.ts).
const wrench = "/product/00000000-0000-7000-8000-000000000103";

const saved = (page: Page, action: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/product/${action}`) && response.ok());

test("RF-IN-06: la ubicación y el mínimo quedan guardados", async ({ page }) => {
  await signedIn(page, wrench);
  await expect(page.getByText("Pasillo 2 · Estante C").first()).toBeVisible();
  await page.getByRole("button", { name: "Editar ubicación y mínimo" }).first().click();
  await page.getByLabel("Dónde está en el local").fill("Pasillo 5 · Cajón 2");
  await page.getByLabel(/Stock mínimo/).fill("1");
  const isSaved = saved(page, "place");
  await page.getByRole("button", { name: "Guardar" }).click();
  await isSaved;
  await page.reload();
  await expect(page.getByText("Pasillo 5 · Cajón 2").first()).toBeVisible();
  await expect(page.getByText("Está por debajo del mínimo")).toBeHidden();
});

test("RF-IN-12: dar de baja con un motivo escrito descuenta del stock", async ({ page }) => {
  await signedIn(page, wrench);
  await page.getByRole("button", { name: "Dar de baja" }).first().click();
  await page.getByRole("radio", { name: "Otro" }).click();
  await page.getByLabel("¿Por qué?").fill("Muestra para un cliente");
  const isSaved = saved(page, "writeOff");
  await page.getByRole("dialog").getByRole("button", { name: "Dar de baja" }).click();
  await expect(page.getByText("Se dio de baja 1 un. · Muestra para un cliente")).toBeVisible();
  await isSaved;
  await page.reload();
  await expect(page.getByText("2 un.").first()).toBeVisible();
});

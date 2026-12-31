// CU-08 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-12 RF-LP-07: a product's own screen against the real backend: where it is
// and its minimum, and units written off with a reason written for «Otro», still so after reloading; with a real
// name long enough to take two lines, the history's bars and labels stay clear of its caption.
import { expect, test, type Page, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

// The wrench of the common invented data (db/seed/commonIds.ts): 3 counted, at Pasillo 2 (db/seed/product.ts).
const wrench = "/product/00000000-0000-7000-8000-000000000103";

// How far the history's bars and labels reach past the top of its caption's text (0 or less: clear of it); the
// text's own box, without the line's leading.
const historyOverlap = (page: Page): Promise<number> =>
  page.getByText(/^Precio de lista sin IVA ·/).evaluate((caption) => {
    const bars = caption.previousElementSibling;
    const reach = [...(bars?.querySelectorAll("*") ?? [])].map((each) => each.getBoundingClientRect().bottom);
    const text = document.createRange();
    text.selectNodeContents(caption);
    const top = Math.min(...[...text.getClientRects()].map((rect) => rect.top));
    return Math.max(...reach) - top;
  });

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
  await page.getByRole("dialog").getByRole("radio", { name: "Otro" }).click();
  await page.getByLabel("¿Por qué?").fill("Muestra para un cliente");
  const isSaved = saved(page, "writeOff");
  await page.getByRole("dialog").getByRole("button", { name: "Dar de baja" }).click();
  await expect(page.getByText("Se dio de baja 1 un. · Muestra para un cliente")).toBeVisible();
  await isSaved;
  await page.reload();
  await expect(page.getByText("2 un.").first()).toBeVisible();
});

test("RF-LP-07: con un nombre largo, las barras del historial no se pisan con su leyenda", async ({
  page,
}) => {
  await signedIn(page, wrench);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/serie 700 cr-v/i);
  expect(await historyOverlap(page)).toBeLessThanOrEqual(0);
  await page.getByRole("radio", { name: "1 año" }).click();
  await page.getByText(/en 1 año$/).waitFor();
  expect(await historyOverlap(page)).toBeLessThanOrEqual(0);
});

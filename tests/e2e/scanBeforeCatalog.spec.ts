// RF-VE-01 RF-VE-10 RF-LP-19 (ADR-0029 §4): on a computer that never had the catalog, a code scanned in Productos
// before the first download ends waits for it in the Escanear window («Preparando los productos…») and then gives
// its product; it is never taken for an unknown one. The download is held until the code was read.
import { expect, test } from "@playwright/test";
import { fakeBarcodeCamera } from "./fakeBarcodeCamera";
import { signedIn } from "./signedIn";

// A Fixnova product: the ERPA list other tests import (lists.spec.ts) leaves it as the invented data has it.
const cement = { code: "7798234563857", name: "Cemento de contacto Fixnova 250 cc" };

test("RF-VE-01 RF-VE-10 RF-LP-19: un código escaneado antes de que llegue el catálogo espera y da su producto", async ({
  page,
}) => {
  await fakeBarcodeCamera(page.context());
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/catalog/full", async (route) => {
    await held;
    await route.continue();
  });
  await signedIn(page, "/catalog");
  await page.evaluate((code) => (globalThis.e2eCode = code), cement.code);
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const window = page.getByRole("dialog", { name: "Escanear" });
  await expect(window.getByText("Preparando los productos…")).toBeVisible();
  await expect(window.getByText("Apenas estén, busco «7 798 2345 6385 7».")).toBeVisible();
  release();
  await expect(page.getByText(`Se escaneó «${cement.name}»`)).toBeVisible();
  await expect(window).toBeHidden();
});

// RF-VE-01 RF-VE-10 RF-LP-19 (ADR-0029 §4): on a computer that never had the catalog, a code scanned in Productos
// before the first download ends waits for it in the Escanear window («Preparando los productos…») and then gives
// its product; it is never taken for an unknown one. The download is held until the code was read.
import { gunzipSync, gzipSync } from "node:zlib";
import { expect, test, type Route } from "@playwright/test";
import { byComputer } from "./byComputer";
import { fakeBarcodeCamera } from "./fakeBarcodeCamera";
import { signedIn } from "./signedIn";

// A Fixnova product: the ERPA list other tests import (lists.spec.ts) leaves it as the invented data has it.
const cement = { code: "7798234563857", name: "Cemento de contacto Fixnova 250 cc" };

// The server's own download with only the cement in it. Drawing the whole list once it arrives is what this test
// would otherwise wait for, and that grows with what earlier tests imported and with the machine's load (over 5 s
// in a busy full run); the wait for the catalog is the same with one row.
const onlyCement = async (route: Route): Promise<void> => {
  const response = await route.fetch();
  const full = JSON.parse(gunzipSync(await response.body()).toString()) as { rows: { barcodes: string[] }[] };
  const rows = full.rows.filter(({ barcodes }) => barcodes.includes(cement.code));
  const body = gzipSync(JSON.stringify({ ...full, rows }));
  await route.fulfill({
    response,
    body,
    headers: { ...response.headers(), "content-length": String(body.length) },
  });
};

test("RF-VE-01 RF-VE-10 RF-LP-19: un código escaneado antes de que llegue el catálogo espera y da su producto", async ({
  page,
}) => {
  await fakeBarcodeCamera(page.context());
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/catalog/full", async (route) => {
    await held;
    await onlyCement(route);
  });
  await signedIn(page, "/catalog");
  await page.evaluate((code) => (globalThis.e2eCode = code), cement.code);
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const window = page.getByRole("dialog", { name: "Escanear" });
  await byComputer(window);
  await expect(window.getByText("Preparando los productos…")).toBeVisible();
  await expect(window.getByText("Apenas estén, busco «7 798 2345 6385 7».")).toBeVisible();
  release();
  await expect(page.getByText(`Se escaneó «${cement.name}»`)).toBeVisible();
  await expect(window).toBeHidden();
});

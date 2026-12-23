// CU-04 RF-LP-01 RF-LP-03 RF-LP-06 RF-LP-07 RF-LP-18: import ERPA's sample list in Planillas: the parser recognises
// it, asks whether its prices include VAT marked with the previous answer, imports it with its file, and Historial
// shows what it changed.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

const sample = "docs/analisis/muestras/Lista ERPA.xlsx";

test("RF-LP-01: importar la lista de ERPA y ver qué cambió", async ({ page }) => {
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  await (await chooser).setFiles(sample);

  await expect(page.getByText("¿Los precios de esta planilla incluyen IVA?")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Sin IVA" })).toBeChecked();
  await page.getByRole("button", { name: "Confirmar e importar" }).click();
  await expect(page.getByText("Se importó ERPA · sin IVA, como la vez anterior")).toBeVisible();
  await expect(page.getByText("Última importación")).toBeVisible();
  await expect(page.getByText("Lista ERPA.xlsx").first()).toBeVisible();
  // RF-LP-18: the sheet just imported has its file.
  await expect(page.getByRole("button", { name: "Descargar Lista ERPA.xlsx" })).toBeVisible();

  await page.goto("/price-history");
  await expect(page.getByText("ERPA · Hoy, 12:00").first()).toBeVisible();
});

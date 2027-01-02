// CU-04 RF-LP-01 RF-LP-03 RF-LP-07 RF-LP-18 RF-LP-22: import ERPA's sample list in Planillas: its recipe recognises it, its questions are answered, it
// stays with its file and its cells checked, and Historial shows what it changed.
import { expect, test } from "@playwright/test";
import { importErpa } from "./listSheets";
import { signedIn } from "./signedIn";

const sample = "docs/analisis/muestras/Lista ERPA.xlsx";

test("RF-LP-01: importar la lista de ERPA y ver qué cambió", async ({ page }) => {
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  await importErpa(page, sample);
  await expect(page.getByText("Lista ERPA.xlsx").first()).toBeVisible();
  // RF-LP-18: the sheet just imported has its file.
  await expect(page.getByRole("button", { name: "Descargar Lista ERPA.xlsx" })).toBeVisible();

  await page.goto("/price-history");
  await expect(page.getByText("ERPA · Hoy, 12:00").first()).toBeVisible();
});

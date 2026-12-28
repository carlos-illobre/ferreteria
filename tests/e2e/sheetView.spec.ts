// CU-27 RF-VP-01 RF-VP-04 RF-VP-07 RF-VP-09 RF-VP-26 RF-VP-31: a supplier's sheet opened from Planillas, against the real
// server: one imported, one nobody can read yet, and what somebody who only sees them finds.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

interface Upload {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

const upload = async (page: Page, file: string | Upload): Promise<void> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  await (await chooser).setFiles(file);
};

test("RF-VP-01: la planilla importada, con su encabezado fijo, y con el teclado", async ({ page }) => {
  await signedIn(page, "/lists");
  await upload(page, "docs/analisis/muestras/Lista ERPA.xlsx");
  await page.getByRole("button", { name: "Confirmar e importar" }).click();
  await page.getByRole("button", { name: "Ver Lista ERPA.xlsx" }).click();

  await expect(page.getByRole("heading", { name: "Planilla de ERPA" })).toBeVisible();
  await expect(page.getByText("Precios del proveedor, no de venta")).toBeVisible();
  const sheet = page.getByRole("grid", { name: "Principal" });
  await expect(
    sheet.getByText("ADHESIVO DE CONTACTO SUPRABOND TRANSPARENTE PRECISIÓN 100 ML ESTUCHE"),
  ).toBeAttached();
  await sheet.focus();
  await page.keyboard.press("End");
  await expect(sheet.locator('[aria-rowindex="730"]')).toBeInViewport();
  await expect(sheet.getByText("ListaPrecio_Id")).toBeInViewport();
  await page
    .getByRole("link", { name: "Planillas" })
    .or(page.getByRole("button", { name: "Planillas" }))
    .first()
    .click();
  await expect(page.getByText("Importaciones anteriores")).toBeVisible();
});

test("RF-VP-04: una que ningún lector reconoce, con las letras de las columnas", async ({ page }) => {
  await signedIn(page, "/lists");
  const text = "Bulonera de ejemplo;;\nMedida;Precio;<b>Nota</b>\n1/4;1.234,50;sin IVA";
  await upload(page, { name: "bulones.csv", mimeType: "text/csv", buffer: Buffer.from(text) });
  await page.getByRole("button", { name: "Ver bulones.csv" }).first().click();
  const sheet = page.getByRole("grid");
  await expect(sheet.getByRole("columnheader", { name: "B", exact: true })).toBeVisible();
  await expect(sheet.getByText("1.234,50")).toBeVisible();
  // ADR-0059 §5: what a cell says is never HTML.
  await expect(sheet.getByText("<b>Nota</b>")).toBeVisible();
});

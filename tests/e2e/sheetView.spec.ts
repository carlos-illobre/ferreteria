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

// The one list these tests import: the server is the same for every spec, and another one would fill their catalogue.
const openErpa = async (page: Page): Promise<void> => {
  await signedIn(page, "/lists");
  const imported = page.waitForResponse((response) => response.url().endsWith("/api/lists/import"));
  await upload(page, "docs/analisis/muestras/Lista ERPA.xlsx");
  // Already in force by another test, it is not imported again (RF-LP-20).
  const { kind } = (await (await imported).json()) as { kind: string };
  if (kind === "vat") await page.getByRole("button", { name: "Confirmar e importar" }).click();
  await page.getByRole("button", { name: "ERPA Lista ERPA.xlsx", exact: true }).click();
};

test("RF-VP-01: la planilla importada, con su encabezado fijo, y con el teclado", async ({ page }) => {
  await openErpa(page);

  await expect(page.getByRole("heading", { name: "Planilla de ERPA" })).toBeVisible();
  await expect(page.getByText("Precios del proveedor, no de venta")).toBeVisible();
  const sheet = page.getByRole("grid", { name: "Principal" });
  await expect(
    sheet.getByText("ADHESIVO DE CONTACTO SUPRABOND TRANSPARENTE PRECISIÓN 100 ML ESTUCHE"),
  ).toBeAttached();
  await sheet.focus();
  await page.keyboard.press("End");
  await expect(sheet.locator('[aria-rowindex="99"]')).toBeInViewport();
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
  // As wide as few lists are: only the columns in sight are drawn (RNF-20).
  const wide = (word: string): string =>
    Array.from({ length: 147 }, (_, at) => `${word} ${at + 4}`).join(";");
  const text = `Bulonera de ejemplo;;\nMedida;Precio;<b>Nota</b>;${wide("Título")}\n1/4;1.234,50;sin IVA;${wide("Dato")};Remate`;
  await upload(page, { name: "bulones.csv", mimeType: "text/csv", buffer: Buffer.from(text) });
  await page.getByRole("button", { name: "¿? bulones.csv", exact: true }).first().click();
  const sheet = page.getByRole("grid");
  await expect(sheet.getByRole("columnheader", { name: "B", exact: true })).toBeVisible();
  await expect(sheet.getByText("1.234,50")).toBeVisible();
  // ADR-0059 §5: what a cell says is never HTML.
  await expect(sheet.getByText("<b>Nota</b>")).toBeVisible();

  // RF-VP-16, RF-VP-21: a match in the last column comes into sight, under its letter, and its row opens.
  await expect(sheet.getByText("Remate")).toHaveCount(0);
  await page.getByPlaceholder("Buscá en la planilla").fill("remate");
  await expect(sheet.locator("mark")).toBeInViewport();
  await expect(sheet.getByRole("columnheader", { name: "EU", exact: true })).toBeInViewport();
  await sheet.getByText("Remate").click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByText("Columna EU")).toBeAttached();
  await expect(panel.getByText("Dato 77")).toBeAttached();
  await page.keyboard.press("Escape");
  await sheet.evaluate((box) => box.scrollTo({ left: 0 }));
  await expect(sheet.getByText("1.234,50")).toBeInViewport();
  await expect(sheet.getByText("Remate")).toHaveCount(0);
});

// RF-VP-16 to RF-VP-19, RF-VP-26: without the mouse.
test("RF-VP-16: buscar en la planilla solo con el teclado", async ({ page }) => {
  await openErpa(page);
  const sheet = page.getByRole("grid");
  await expect(sheet).toBeVisible();

  await page.keyboard.press("Control+f");
  await page.keyboard.type("adhesivo suprabond");
  const count = page.getByRole("status").filter({ hasText: /\d de / });
  await expect(count).toHaveText(/^1 de \d+$/);
  await expect(sheet.locator("mark").first()).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(count).toHaveText(/^2 de \d+$/);
  await page.keyboard.press("Shift+Enter");
  await expect(count).toHaveText(/^1 de \d+$/);
  await page.keyboard.press("ArrowDown");
  await expect(sheet).toBeFocused();

  // RF-VP-21, RF-VP-26: Enter opens the row, with our price and stock; Esc goes back to the sheet.
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog");
  await expect(panel.getByText("Precio de venta")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Agregar a la venta" })).toBeVisible();
  await expect(panel.getByText("Los precios de acá son los del proveedor")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(sheet).toBeFocused();

  await page.getByPlaceholder("Buscá en la planilla").fill("no hay nada así");
  await expect(page.getByText("Ninguna fila tiene «no hay nada así»")).toBeVisible();
});

// CU-04 RF-LP-02 RF-LP-06 RF-LP-20 RF-LP-21 RF-LP-22 P-32: a sheet on its way: each step of its screen (/lists/path/:id), «Sin terminar» and the windows of
// Planillas, and the notice on any other screen.
import { test, type Page } from "@playwright/test";
import { open, type Mode } from "./open";
import { shot } from "./shot";

// What the mocks read of the page's storage (features/lists/mocks).
const keep = async (page: Page, name: string, value: string): Promise<void> => {
  await page.addInitScript(([key, said]) => sessionStorage.setItem(`/|${key}`, String(said)), [name, value]);
};

const openStep = async (page: Page, step: string): Promise<void> => {
  await keep(page, "mock-step", step);
  await open(page, "/lists/path/new", { ready: "Planilla" });
};

for (const mode of ["light", "dark"] as Mode[]) {
  test(`a question with its amounts, ${mode}`, async ({ page }) => {
    await open(page, "/lists/path/unanswered", { mode, ready: "¿Cuál es el precio que pagamos nosotros?" });
    await shot(page, "sheet-path-unanswered");
  });
}

for (const step of ["processing", "supplier", "price", "vat", "importing", "imported"])
  test(`a new sheet: ${step}`, async ({ page }) => {
    await openStep(page, step);
    await shot(page, `sheet-path-${step}`);
  });

for (const id of ["again", "jump", "down", "column", "renamed", "recoded", "note", "mark", "noKey", "failed"])
  test(`another sheet: ${id}`, async ({ page }) => {
    await open(page, `/lists/path/${id}`, { ready: "Planilla" });
    await shot(page, `sheet-path-${id}`);
  });

test("«Ninguno de estos»", async ({ page }) => {
  await open(page, "/lists/path/unanswered", { ready: "Ninguno de estos" });
  await page.getByRole("button", { name: "Ninguno de estos" }).click();
  await page.getByRole("textbox").fill("Al precio de Lista nos descuentan el 30 %");
  await shot(page, "sheet-path-told");
});

test("pointing at the right cell", async ({ page }) => {
  await open(page, "/lists/path/unanswered", { ready: "Ninguno de estos" });
  await page
    .getByRole("button", { name: /8\.403,75/ })
    .last()
    .click();
  await page.getByText("Usar esta celda").scrollIntoViewIfNeeded();
  await shot(page, "sheet-path-pointed");
});

for (const shown of ["processing", "waiting", "importing"])
  test(`«Sin terminar»: ${shown}`, async ({ page }) => {
    await keep(page, "mock-unfinished", shown);
    await open(page, "/lists", { ready: "Sin terminar" });
    await shot(page, `lists-unfinished-${shown}`);
  });

test("RF-LP-20: an older list", async ({ page }) => {
  await open(page, "/lists?older=older", { ready: "Esta lista es más vieja" });
  await shot(page, "lists-older");
});

test("RF-LP-20: the list in force again", async ({ page }) => {
  await open(page, "/lists", { ready: "Importaciones anteriores" });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /^(Elegir|Importar) archivo$/ }).click();
  const file = { name: "repetida.xlsx", mimeType: "application/vnd.ms-excel", buffer: Buffer.from("") };
  await (await chooser).setFiles(file);
  await page.getByText("Esta planilla ya está importada").waitFor();
  await shot(page, "lists-same");
});

test("RF-LP-06: the VAT of a list", async ({ page }) => {
  await open(page, "/lists", { ready: "ERPA" });
  await page.getByRole("button", { name: "Cambiar el IVA de ERPA" }).click();
  await page.getByRole("radio", { name: "Con IVA" }).click();
  await shot(page, "lists-vat");
});

test("RF-LP-02: «Rehacer la receta»", async ({ page }) => {
  await open(page, "/lists/sheet/erpa", { ready: "Rehacer la receta" });
  await page.getByRole("button", { name: "Rehacer la receta" }).click();
  await page.getByText("La receta es la forma").waitFor();
  await shot(page, "sheet-redo");
});

test("RF-LP-23: a sheet opened at a row", async ({ page }) => {
  await open(page, "/lists/sheet/erpa?tab=Principal&row=24", { ready: "Precios del proveedor" });
  await shot(page, "sheet-at-row");
});

test("RF-LP-21: the notice on another screen", async ({ page }) => {
  await keep(page, "mock-notice", "1");
  await keep(page, "mock-unfinished", "waiting");
  await open(page, "/sell", { ready: "Una pregunta sobre la planilla" });
  await shot(page, "sell-sheet-notice");
});

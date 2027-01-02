// CU-04 RF-LP-02 RF-LP-20, ADR-0067 §3 §5: a list with a column nobody knew waits for somebody to be sure: «No importar» takes it away and
// «Importar igual» imports it; and 3GE's sample waits for its recipe, with nothing imported.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { read, utils, write } from "xlsx";
import { signedIn } from "./signedIn";

const samples = "docs/analisis/muestras";

// ERPA's sample with one column more; each call, another file.
const withNewColumn = (): Buffer => {
  const book = read(readFileSync(`${samples}/Lista ERPA.xlsx`));
  const sheet = book.Sheets["Principal"];
  if (!sheet) throw new Error("The sample has no list.");
  utils.sheet_add_aoa(sheet, [["Medida nueva"], [crypto.randomUUID()]], { origin: "N1" });
  return write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
};

const upload = async (page: Page, name: string, buffer: Buffer): Promise<void> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  const imported = page.waitForResponse((response) => response.url().endsWith("/api/lists/import"));
  await (
    await chooser
  ).setFiles({
    name,
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer,
  });
  await imported;
};

test("RF-LP-20: una lista con una columna nueva espera; «No importar» la saca e «Importar igual» la importa", async ({
  page,
}) => {
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  await upload(page, "erpa con medida.xlsx", withNewColumn());
  await expect(page.getByRole("heading", { name: "¿Importar la lista de ERPA?" })).toBeVisible();
  await expect(page.getByText(/Tiene .*«Medida nueva».* no se/).first()).toBeVisible();
  await expect(page.getByText("Falta confirmar")).toBeVisible();
  await page.getByRole("button", { name: "No importar" }).click();
  await expect(page.getByText("No se importó «erpa con medida.xlsx»")).toBeVisible();
  await expect(page.getByText("Falta confirmar")).toHaveCount(0);

  // Settled, what is left is the question ERPA's lists always have.
  await upload(page, "erpa otra vez.xlsx", withNewColumn());
  await page.getByRole("button", { name: "Importar igual" }).click();
  await page.getByRole("button", { name: "Confirmar e importar" }).click();
  await expect(page.getByText("Se importó ERPA · sin IVA, como la vez anterior")).toBeVisible();
  await expect(page.getByText("Comparado con el lector: 98 productos, 0 diferencias")).toBeVisible();
});

test("RF-LP-02: la planilla de 3GE espera su receta: no se importa sola", async ({ page }) => {
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  const name = "Lista 3GE 26-08-26.xlsx";
  await upload(page, name, readFileSync(`${samples}/${name}`));
  await expect(page.getByText(name).first()).toBeVisible();
  await expect(page.getByText("Sin lector").first()).toBeVisible();
});

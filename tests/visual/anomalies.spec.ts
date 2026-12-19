// CU-03 RF-AN-02 RF-LP-02 RF-LP-04 RNF-31 Anomalías (/anomalies): the approved look of the screen, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openAnomalies = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/anomalies", { mode, ready: "Llegó una planilla que no sabemos leer" });

// The computer opens a row in the side card; the phone, in its page.
const openRow = (page: Page, title: string): Promise<void> => page.getByText(title).first().click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openAnomalies(page, mode);
    await shot(page, "anomalies-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openAnomalies(page));

  test("since", async ({ page }) => {
    await page.getByRole("button", { name: "Cuándo" }).click();
    // A dropdown on the computer, a sheet on the phone.
    await page.getByRole("menuitem", { name: "Hoy" }).waitFor();
    await shot(page, "anomalies-since");
  });

  test("page (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openRow(page, "La factura de ERPA trae otro precio");
    await page.getByRole("dialog", { name: "Precio" }).waitFor();
    await shot(page, "anomalies-page");
  });

  test("reviewed ones (phone: asked for)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByRole("button", { name: "Ver revisadas" }).click();
    await shot(page, "anomalies-reviewed-list");
  });
});

// Each kind of detail on the side card (the phone's page shows the same detail).
test.describe("states", () => {
  test.beforeEach(({ page }) => {
    test.skip(isPhone());
    return openAnomalies(page);
  });

  test("sheet that could not be read", async ({ page }) => {
    await openRow(page, "Llegó una planilla que no sabemos leer");
    await shot(page, "anomalies-parser");
  });

  // RF-LP-02: the parser asked for (the anomaly stays open), and the one the new parser did not recognise.
  test("sheet: parser asked", async ({ page }) => {
    await openRow(page, "Llegó una planilla que no sabemos leer");
    await page.getByRole("button", { name: "Pedir el lector nuevo" }).click();
    await page.getByText("Lector pedido el 11/12").last().waitFor();
    await shot(page, "anomalies-parser-asked");
  });

  test("sheet: not recognised", async ({ page }) => {
    await openRow(page, "Precios Bulonera Oeste.xls");
    await shot(page, "anomalies-parser-not-recognized");
  });

  // RNF-31: the request could not be opened (the mocks' server has no token): the sample to download instead.
  test("sheet: no automatic request", async ({ page }) => {
    await openRow(page, "Precios Bulonera Oeste.xls");
    await page.getByRole("button", { name: "Pedir el lector otra vez" }).click();
    await page.getByText("El pedido automático no está configurado.").waitFor();
    await shot(page, "anomalies-parser-sample");
  });

  // RF-LP-04: closed by itself when the new parser imported the sheet.
  test("sheet: closed by itself", async ({ page }) => {
    await openRow(page, "IXNOVA lista 48.xlsx");
    await shot(page, "anomalies-parser-imported");
  });

  test("provisional product", async ({ page }) => {
    await openRow(page, "Producto provisorio para vincular");
    await shot(page, "anomalies-provisional");
  });

  test("reviewed", async ({ page }) => {
    await openRow(page, "Diferencia en el cierre de caja");
    await shot(page, "anomalies-reviewed");
  });

  test("comment typed", async ({ page }) => {
    await page.getByPlaceholder(/^Por ejemplo: llamé al proveedor/).fill("Llamé al proveedor");
    await shot(page, "anomalies-comment");
  });
});

test("empty after filtering", async ({ page }) => {
  await openAnomalies(page);
  await page.getByRole("radio", { name: /^Provisorio/ }).click();
  await page.getByRole("button", { name: "Cuándo" }).click();
  await page.getByRole("menuitem", { name: "Hoy" }).click();
  await shot(page, "anomalies-none");
});

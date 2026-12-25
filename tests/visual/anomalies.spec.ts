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

// RF-AN-02 RF-AN-04 RF-AN-07 ADR-0052: the kinds each person sees by their permissions (the sample account sees them
// all): errors with how many times and the detail for whoever fixes the application, security and backup ones.
const permissionKinds = [
  ["Error inesperado en el servidor", "anomalies-server-error"],
  ["Error inesperado en la pantalla", "anomalies-screen-error"],
  ["Otros errores de pantalla", "anomalies-other-screen-errors"],
  ["Pedido que la pantalla no ofrece", "anomalies-suspicious-request"],
  ["Demasiados reportes de errores desde una cuenta", "anomalies-too-many-reports"],
  ["Registro cambiado por fuera de la aplicación", "anomalies-changed-outside"],
  ["Una copia achicó mucho", "anomalies-backup-shrank"],
  ["Falló una copia de seguridad", "anomalies-backup-failed"],
  ["La prueba de restauración falló", "anomalies-restore-test-failed"],
] as const;

for (const [title, name] of permissionKinds) {
  test(`kind: ${name}`, async ({ page }) => {
    await openAnomalies(page);
    await openRow(page, title);
    await page.getByText(title).last().waitFor();
    await shot(page, name);
  });
}

test("kind: detail for whoever fixes the application", async ({ page }) => {
  test.skip(isPhone());
  await openAnomalies(page);
  await openRow(page, "Error inesperado en el servidor");
  await page.getByText("Detalle para quien arregla la aplicación").last().click();
  await page.getByText("POST /api/sell/charge · 500").scrollIntoViewIfNeeded();
  await shot(page, "anomalies-server-error-detail");
});

// RF-AN-01: Seguridad is under «Más»; chosen there, it gets its chip.
test("chip Seguridad", async ({ page }) => {
  await openAnomalies(page);
  await page.getByRole("button", { name: /^Más\s*\d/ }).click();
  await page.getByRole("menuitem", { name: /Seguridad/ }).click();
  await shot(page, "anomalies-security");
});

// RF-US-29: a kind only one permission reviews asks to confirm who marks it reviewed (the mocks' ?confirmar=): the
// phone's fingerprint, or a code for it on the computer, whose countdown moves every second.
test("review that asks to confirm", async ({ page }) => {
  await open(page, "/anomalies?confirmar=approved", { ready: "Llegó una planilla que no sabemos leer" });
  await openRow(page, "Una copia achicó mucho");
  await page.getByPlaceholder(/^(Por ejemplo: qué se hizo|Comentario para)/).fill("Era esperado");
  await page.getByRole("button", { name: "Marcar revisada" }).filter({ visible: true }).click();
  await page.getByRole("dialog", { name: "Confirmá que sos vos" }).waitFor();
  const left = page.getByText(/^El código cambia en/).locator("b");
  await shot(page, "anomalies-confirm", { mask: isPhone() ? [] : [left] });
});

// RF-AN-01: with more than five kinds, the chips fit in one row and the rest go under «Más» (a sheet on the phone).
test("more kinds", async ({ page }) => {
  await openAnomalies(page);
  await page.getByRole("button", { name: /^Más\s*\d/ }).click();
  await page.getByRole("menuitem", { name: /Seguridad/ }).waitFor();
  await shot(page, "anomalies-more-kinds");
});

// S5 SRV-10: the list comes in pages; at its end, «Ver más antiguas» (the phone asks for the reviewed ones first).
test("older ones in pages", async ({ page }) => {
  await open(page, "/anomalies?anomalies=many", { ready: "Llegó una planilla que no sabemos leer" });
  if (isPhone()) await page.getByRole("button", { name: "Ver revisadas" }).click();
  await page.getByRole("button", { name: "Ver más antiguas" }).scrollIntoViewIfNeeded();
  await shot(page, "anomalies-older");
});

// S5 UI-3 UI-4: a sheet whose name hides its real end reads as it is; one of 255 letters without spaces breaks inside
// the list and the card.
test("names from elsewhere", async ({ page }) => {
  await open(page, "/anomalies?anomalies=odd", { ready: "Llegó una planilla que no sabemos leer" });
  await openRow(page, "facturagnp.exe");
  await shot(page, "anomalies-odd-names");
});

test("a long name, open", async ({ page }) => {
  await open(page, "/anomalies?anomalies=odd", { ready: "Llegó una planilla que no sabemos leer" });
  await openRow(page, "lista-precios");
  await shot(page, "anomalies-long-name");
});

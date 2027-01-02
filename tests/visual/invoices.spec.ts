// CU-15 Facturas (/invoices): the approved look of the screen, its views, its layers and its states.
import { test, type Page } from "@playwright/test";
import { byComputer } from "../e2e/byComputer";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openInvoices = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/invoices", { mode, ready: "Fotografiar una factura" });

// «Lista | Tablero» (only icons on the phone); the board is the default.
const showList = (page: Page): Promise<void> => page.getByRole("radio", { name: "Lista" }).click();

// A card of the board (the phone starts on «Vencidas», where the overdue ERPA one is).
const openCard = (page: Page, number: string): Promise<void> =>
  page.getByRole("article").filter({ hasText: number }).click();

const openCamera = (page: Page): Promise<void> =>
  page.getByRole("button", { name: "Fotografiar una factura" }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openInvoices(page, mode);
    await shot(page, "invoices-default");
  });
}

test.describe("views and layers", () => {
  test.beforeEach(({ page }) => openInvoices(page));

  test("list", async ({ page }) => {
    await showList(page);
    await shot(page, "invoices-list");
  });

  test("detail", async ({ page }) => {
    await openCard(page, "A 0004-00018342");
    await page.getByRole("dialog", { name: "ERPA" }).waitFor();
    await shot(page, "invoices-detail");
  });

  test("camera", async ({ page }) => {
    await openCamera(page);
    await page.getByRole("dialog", { name: "Sacarle una foto a la factura" }).waitFor();
    await shot(page, "invoices-camera");
  });

  test("review", async ({ page }) => {
    await openCamera(page);
    if (!isPhone()) await byComputer(page);
    await page.getByRole("button", { name: /^Sacar la foto/ }).click();
    // The computer checks it first (RF-GE-19).
    if (!isPhone()) await page.getByRole("button", { name: "Usar esta foto" }).click();
    await page.getByRole("dialog", { name: "Revisá la factura" }).waitFor();
    await shot(page, "invoices-review");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openInvoices(page));

  test("paid (list)", async ({ page }) => {
    await showList(page);
    await page.getByRole("radio", { name: /^Pagadas/ }).click();
    await shot(page, "invoices-paid");
  });

  // A paid invoice only has «Cerrar».
  test("paid detail", async ({ page }) => {
    test.skip(isPhone());
    await openCard(page, "A 0002-00044987");
    await page.getByRole("dialog", { name: "3GE" }).waitFor();
    await shot(page, "invoices-detail-paid");
  });
});

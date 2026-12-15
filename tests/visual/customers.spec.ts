// CU-14 Clientes (/customers): the approved look of the screen, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openCustomers = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/customers", { mode, ready: "Herrería Hermanos Gómez" });

const search = (page: Page): Promise<void> =>
  page.getByPlaceholder(isPhone() ? "Buscá un cliente" : "Buscá un cliente por nombre").fill("zzzz");

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openCustomers(page, mode);
    await shot(page, "customers-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openCustomers(page));

  test("new customer", async ({ page }) => {
    await page.getByRole("button", { name: "Agregar un cliente" }).click();
    await page.getByRole("dialog", { name: "Nuevo cliente" }).waitFor();
    await shot(page, "customers-new");
  });

  // The computer has them in the side card, always in sight.
  test("top debtors and collected (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByText("Los que más deben y lo cobrado").click();
    await shot(page, "customers-summary");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openCustomers(page));

  test("search with no results", async ({ page }) => {
    await search(page);
    await shot(page, "customers-none");
  });

  test("new customer with invoice A", async ({ page }) => {
    test.skip(isPhone());
    await page.getByRole("button", { name: "Agregar un cliente" }).click();
    await page.getByRole("radio", { name: "A · Empresa con CUIT" }).click();
    await shot(page, "customers-new-invoice-a");
  });
});

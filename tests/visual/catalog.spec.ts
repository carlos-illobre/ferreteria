// CU-06 Productos (/catalog): the approved look of the screen, its layers and its states.
import { test, type Locator, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openCatalog = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/catalog", { mode, ready: "Cemento de contacto Fixnova" });

const search = (page: Page): Locator =>
  page.getByPlaceholder(isPhone() ? "Buscá un producto" : "Buscá por nombre, marca o código");

const openSuppliers = (page: Page): Promise<void> =>
  page.getByRole("button", { name: /Todos los proveedores/ }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openCatalog(page, mode);
    await shot(page, "catalog-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openCatalog(page));

  test("supplier", async ({ page }) => {
    await openSuppliers(page);
    await page.getByPlaceholder("Buscar entre 20 proveedores").waitFor();
    await shot(page, "catalog-supplier");
  });

  test("product page (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByText('Llave ajustable profesional 6" serie 700 Cr-V').click();
    await page.getByRole("button", { name: "Sumar al pedido de ERPA" }).waitFor();
    await shot(page, "catalog-product");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openCatalog(page));

  test("search with no results", async ({ page }) => {
    await search(page).fill("zzzz");
    await page.getByText(isPhone() ? "Sin resultados" : "No encontramos «zzzz»").waitFor();
    await shot(page, "catalog-none");
  });

  // A supplier with no products: the list and the side card both empty.
  test("empty after filtering", async ({ page }) => {
    test.skip(isPhone());
    await openSuppliers(page);
    await page.getByText("Abrasivos Cuyo").click();
    await page.getByText("No hay productos con ese filtro").waitFor();
    await shot(page, "catalog-filtered-none");
  });

  // A product never sold has no price yet (RF-PR-03): «Elegí el %».
  test("product without price", async ({ page }) => {
    test.skip(isPhone());
    await page.getByText("Adhesivo de contacto Suprabond transparente 100 ml").first().click();
    await page.getByRole("complementary").getByText("Elegí el %").waitFor();
    await shot(page, "catalog-no-price");
  });
});

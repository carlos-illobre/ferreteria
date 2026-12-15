// CU-04 Historial de precios (/price-history): the approved look of the screen, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openHistory = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/price-history", { mode, ready: 'Llave ajustable 6" serie 700 Cr-V Bulit' });

const pickKind = (page: Page, kind: string): Promise<void> =>
  page.getByRole("radiogroup", { name: "Qué cambió" }).getByRole("radio", { name: kind }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openHistory(page, mode);
    await shot(page, "price-history-default");
  });
}

test.describe("views", () => {
  test.beforeEach(({ page }) => openHistory(page));

  // Each kind of change has its own columns: «Bajaron» in green, «Nuevos» with no price before,
  // «Ya no están» with no price now.
  for (const [kind, name] of [
    ["Bajaron", "down"],
    ["Nuevos", "new"],
    ["Ya no están", "gone"],
  ] as const) {
    test(kind, async ({ page }) => {
      await pickKind(page, kind);
      await shot(page, `price-history-${name}`);
    });
  }
});

test.describe("layers", () => {
  test.beforeEach(({ page }) => openHistory(page));

  test("supplier", async ({ page }) => {
    await page.getByRole("button", { name: "Todos los proveedores" }).click();
    await page.getByPlaceholder("Buscar entre 20 proveedores").waitFor();
    await shot(page, "price-history-supplier");
  });

  // The phone chooses the import from a list instead of the computer's column.
  test("import (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByRole("button", { name: "Importación" }).click();
    await page.getByText("3GE · 02/12 · + 3,1 %").waitFor();
    await shot(page, "price-history-import");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openHistory(page));

  test("search with no results", async ({ page }) => {
    test.skip(isPhone());
    await page.getByPlaceholder("Buscá un producto").fill("zzzz");
    await page.getByText("Ninguno con «zzzz»").waitFor();
    await shot(page, "price-history-none");
  });

  // A supplier with no import yet.
  test("no imports", async ({ page }) => {
    await page.getByRole("button", { name: "Todos los proveedores" }).click();
    await page.getByText("Abrasivos Cuyo").click();
    await page.getByText("Todavía no hay importaciones").waitFor();
    await shot(page, "price-history-empty");
  });
});

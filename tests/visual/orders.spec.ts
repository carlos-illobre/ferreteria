// CU-12 Pedidos (/orders): the approved look of the screen, its views («Tablero», «Lista»), its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openOrders = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/orders", { mode, ready: "Por recibir" });

// A card's «Pasar a…»; the phone shows one column at a time.
const moveMenu = async (page: Page, column: string, supplier: string): Promise<void> => {
  if (isPhone()) await page.getByRole("tab", { name: new RegExp(`^${column}`) }).click();
  await page
    .getByRole("region", { name: column })
    .getByRole("article")
    .filter({ hasText: supplier })
    .getByRole("button", { name: "Pasar a…" })
    .click();
};

for (const mode of ["light", "dark"] as const) {
  test(`default (board), ${mode}`, async ({ page }) => {
    await openOrders(page, mode);
    await shot(page, "orders-default");
  });
}

test("list", async ({ page }) => {
  await openOrders(page);
  await page.getByRole("radio", { name: "Lista" }).click();
  await page.getByRole("radiogroup", { name: "Filtrar los pedidos" }).waitFor();
  await shot(page, "orders-list");
});

test.describe("layers", () => {
  test.beforeEach(({ page }) => openOrders(page));

  test("new order", async ({ page }) => {
    await page.getByRole("button", { name: "Hacer un pedido" }).click();
    await shot(page, "orders-new");
  });

  test("move", async ({ page }) => {
    await moveMenu(page, "Borrador", "ERPA");
    await shot(page, "orders-move");
  });

  // «Borrador» → «Enviado» asks when it arrives.
  test("arrival", async ({ page }) => {
    await moveMenu(page, "Borrador", "ERPA");
    await page.getByRole("menuitem", { name: /^Enviado/ }).click();
    await shot(page, "orders-arrival");
  });

  // → «Recibido» goes through the photo of the delivery note.
  test("receiving", async ({ page }) => {
    await moveMenu(page, "Enviado", "IXNOVA");
    await page
      .getByRole("menuitem", { name: /^Recibido/ })
      .first()
      .click();
    await shot(page, "orders-receiving");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openOrders(page));

  test("only late", async ({ page }) => {
    await page.getByRole("button", { name: /^Atrasados/ }).click();
    await shot(page, "orders-late");
  });

  // The computer folds the closed columns; the phone has them as one more tab.
  test("closed column open", async ({ page }) => {
    test.skip(isPhone());
    await page.getByRole("button", { name: /^Recibido/ }).click();
    await shot(page, "orders-received");
  });
});

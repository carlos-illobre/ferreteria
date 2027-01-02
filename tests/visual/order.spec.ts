// CU-12 Pedido (/order/<id>): the approved look of the screen (a draft, and one already sent), its
// layers and its states.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

// P-0044: ERPA's draft; P-0043: sent to IXNOVA, on its way; P-0041: sent to 3GE, late.
const openOrder = (page: Page, id = "P-0044", mode: Mode = "light"): Promise<void> =>
  open(page, `/order/${id}`, { mode, ready: "Total sin IVA" });

const search = (page: Page) => page.getByPlaceholder("Sumá un producto de ERPA");

for (const mode of ["light", "dark"] as const) {
  test(`default (draft), ${mode}`, async ({ page }) => {
    await openOrder(page, "P-0044", mode);
    await shot(page, "order-default");
  });
}

test("sent", async ({ page }) => {
  await openOrder(page, "P-0043");
  await shot(page, "order-sent");
});

test.describe("layers", () => {
  test.beforeEach(({ page }) => openOrder(page));

  test("finder", async ({ page }) => {
    await search(page).fill("cinta");
    await shot(page, "order-finder");
  });

  test("arrival", async ({ page }) => {
    await page.getByRole(isPhone() ? "button" : "radio", { name: /^(Elegir…|Actualizar llegada)/ }).click();
    await shot(page, "order-arrival");
  });

  test("line (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByRole("button", { name: /^Llave ajustable profesional/ }).click();
    await shot(page, "order-line");
  });
});

test.describe("states", () => {
  test("finder with no results", async ({ page }) => {
    test.skip(isPhone());
    await openOrder(page);
    await search(page).fill("zzzz");
    await shot(page, "order-finder-none");
  });

  test("late", async ({ page }) => {
    test.skip(isPhone());
    await openOrder(page, "P-0041");
    await shot(page, "order-late");
  });

  test("empty", async ({ page }) => {
    test.skip(isPhone());
    await openOrder(page);
    const remove = page.getByRole("button", { name: "Sacar" });
    while ((await remove.count()) > 0) await remove.first().click();
    await page.getByText("El pedido está vacío").waitFor();
    // Each line taken out leaves a toast with «Deshacer»; they go away by themselves (5 s).
    await expect(page.getByRole("button", { name: "Deshacer" })).toHaveCount(0, { timeout: 10_000 });
    await shot(page, "order-empty");
  });
});

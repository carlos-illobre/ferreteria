// CU-14 Cliente (/customer/<id>): the approved look of a customer's account, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

// Los Álamos has the fullest account; the corner neighbour is blocked; the Gómez owe nothing.
const openCustomer = (page: Page, id = "la", mode: Mode = "light"): Promise<void> =>
  open(page, `/customer/${id}`, { mode, ready: "Pagos" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openCustomer(page, "la", mode);
    await shot(page, "customer-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openCustomer(page));

  test("payments", async ({ page }) => {
    await page.getByRole("radio", { name: "Pagos" }).click();
    await shot(page, "customer-payments");
  });

  // The computer unfolds the line's calculation under its row; the phone opens it in a sheet.
  test("line", async ({ page }) => {
    await page.getByText("Cable unipolar 2,5 mm² celeste").first().click();
    await shot(page, "customer-line");
  });

  test("edit", async ({ page }) => {
    await page.getByRole("button", { name: "Editar los datos" }).click();
    await page.getByRole("dialog", { name: "Editar el cliente" }).waitFor();
    await shot(page, "customer-edit");
  });

  test("charge (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByRole("button", { name: "Cobrar", exact: true }).click();
    await page.getByRole("dialog", { name: "Cobrar" }).waitFor();
    await shot(page, "customer-charge");
  });
});

test.describe("states", () => {
  test("blocked", async ({ page }) => {
    await openCustomer(page, "ve");
    await shot(page, "customer-blocked");
  });

  // Part of the debt: what is left and the purchase paid in part.
  test("paying part", async ({ page }) => {
    test.skip(isPhone());
    await openCustomer(page);
    await page.getByRole("textbox", { name: "Cuánto paga" }).fill("200000");
    await shot(page, "customer-part");
  });

  test("owes nothing", async ({ page }) => {
    await openCustomer(page, "hg");
    await shot(page, "customer-paid-up");
  });
});

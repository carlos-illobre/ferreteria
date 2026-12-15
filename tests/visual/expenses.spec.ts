// CU-15 Costos fijos (/expenses): the approved look of the screen, its views, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openExpenses = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/expenses", { mode, ready: "Contador" });

const openAdd = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Anotar un costo fijo" }).click();
  await page.getByRole("dialog", { name: "Anotar un costo fijo" }).waitFor();
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openExpenses(page, mode);
    await shot(page, "expenses-default");
  });
}

test.describe("views and layers", () => {
  test.beforeEach(({ page }) => openExpenses(page));

  test("list", async ({ page }) => {
    await page.getByRole("radio", { name: "Lista" }).click();
    await shot(page, "expenses-list");
  });

  test("add", async ({ page }) => {
    await openAdd(page);
    await shot(page, "expenses-add");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openExpenses(page));

  // A receipt read fills the form and stays in its box.
  test("add with a receipt read", async ({ page }) => {
    test.skip(isPhone());
    await openAdd(page);
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Subir un archivo" }).click();
    await (
      await chooser
    ).setFiles({ name: "gas.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") });
    await page.getByText("Se leyó el comprobante").waitFor();
    await shot(page, "expenses-add-read");
  });

  // «Alquiler» has nothing to confirm: the board's first column is empty, and says so of Alquiler only.
  test("filtered", async ({ page }) => {
    await page.getByRole("radio", { name: /^Alquiler/ }).click();
    await shot(page, "expenses-filtered");
  });
});

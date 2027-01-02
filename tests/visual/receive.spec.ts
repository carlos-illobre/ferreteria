// CU-13 Recepción (/receive): the approved look of the screen, its steps, its layers and its states.
import { test, type Page } from "@playwright/test";
import { byComputer } from "../e2e/byComputer";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openReceive = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/receive", { mode, ready: "Sacar la foto" });

// Step 2: the photo is taken, on the computer in its window (RF-GE-19), and what it read is checked.
const shoot = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Sacar la foto" }).click();
  if (!isPhone()) {
    const camera = page.getByRole("dialog", { name: "Sacarle una foto al remito" });
    await byComputer(camera);
    await camera.getByRole("button", { name: "Sacar la foto" }).click();
    await camera.getByRole("button", { name: "Usar esta foto" }).click();
  }
  await page.getByRole("button", { name: /^Confirmar y sumar/ }).waitFor();
};

const pickSupplier = (page: Page): Promise<void> =>
  page.getByRole("button", { name: isPhone() ? "Cambiar" : "Proveedor ERPA" }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openReceive(page, mode);
    await shot(page, "receive-default");
  });
}

test.describe("steps", () => {
  test.beforeEach(({ page }) => openReceive(page));

  test("verify", async ({ page }) => {
    await shoot(page);
    await shot(page, "receive-verify");
  });

  test("done", async ({ page }) => {
    await shoot(page);
    await page.getByRole("button", { name: /^Confirmar y sumar/ }).click();
    await page.getByText("Se sumaron 39 unidades al stock").first().waitFor();
    await shot(page, "receive-done");
  });
});

test.describe("layers", () => {
  test.beforeEach(async ({ page }) => {
    await openReceive(page);
    await shoot(page);
  });

  // The phone keeps the photo folded.
  test("photo enlarged", async ({ page }) => {
    if (isPhone()) await page.getByText(/^La foto/).click();
    await page.getByRole("button", { name: "Ver grande" }).click();
    await shot(page, "receive-photo");
  });

  test("supplier", async ({ page }) => {
    await pickSupplier(page);
    await shot(page, "receive-supplier");
  });
});

test.describe("states", () => {
  // Another supplier, with no open order: it is received all the same (RF-CO-07).
  test("no open order", async ({ page }) => {
    test.skip(isPhone());
    await openReceive(page);
    await shoot(page);
    await pickSupplier(page);
    await page.getByRole("option", { name: /^Abrasivos Cuyo/ }).click();
    await page.getByText("No hay un pedido abierto").waitFor();
    await shot(page, "receive-no-order");
  });
});

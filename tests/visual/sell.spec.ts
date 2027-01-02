// CU-09 Vender (/sell): the approved look of the screen, its layers and its states.
import { test, type Locator, type Page } from "@playwright/test";
import { byComputer } from "../e2e/byComputer";
import { countdown } from "./countdown";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";
import { confirmCharge } from "../e2e/confirmCharge";

const openSell = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/sell", { mode, ready: "Lo que lleva" });

const search = (page: Page): Locator => page.getByPlaceholder(/^Buscá un producto/);
const KEY = 'Llave ajustable profesional 6" serie 700 Cr-V';

// The phone opens a line in a sheet; its name and «Poner el precio a mano» lead to the same layers.
const openLine = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: new RegExp(`^${KEY}`) }).click();
  await page.getByRole("dialog", { name: "Renglón" }).waitFor();
};

const openManualPrice = async (page: Page): Promise<void> => {
  if (isPhone()) {
    await openLine(page);
    await page.getByRole("button", { name: "Poner el precio a mano" }).click();
  } else await page.getByRole("button", { name: "$ 15.388", exact: true }).click();
};

const openCustomer = async (page: Page): Promise<void> => {
  if (isPhone()) await page.getByRole("button", { name: "Cobrar", exact: true }).click();
  await page.getByRole("button", { name: /^Sin cliente/ }).click();
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openSell(page, mode);
    await shot(page, "sell-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openSell(page));

  test("finder", async ({ page }) => {
    await search(page).fill("llave");
    await shot(page, "sell-finder");
  });

  test("scan", async ({ page }) => {
    await page.getByRole("button", { name: "Escanear" }).click();
    await shot(page, "sell-scan");
    if (isPhone()) return;
    await byComputer(page);
    await shot(page, "sell-scan-computer");
  });

  test("product", async ({ page }) => {
    if (isPhone()) await openLine(page);
    await page.getByRole("button", { name: KEY, exact: true }).click();
    await shot(page, "sell-product");
  });

  test("manual price", async ({ page }) => {
    await openManualPrice(page);
    await shot(page, "sell-manual-price");
  });

  test("customer", async ({ page }) => {
    await openCustomer(page);
    await shot(page, "sell-customer");
  });

  test("payment (computer: a popover; phone: inside «Cobrar»)", async ({ page }) => {
    test.skip(isPhone());
    await page.getByRole("button", { name: /^Efectivo/ }).click();
    await shot(page, "sell-payment");
  });

  test("payment of a large sale: no name under its amount (computer)", async ({ page }) => {
    test.skip(isPhone());
    await openManualPrice(page);
    await page.getByLabel("Precio por unidad").fill("1170400");
    await page.getByLabel("Precio por unidad").press("Enter");
    await page.getByRole("button", { name: /^Efectivo \$ 1\.250\.000/ }).click();
    await shot(page, "sell-payment-large");
  });

  test("line (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openLine(page);
    await shot(page, "sell-line");
  });

  test("charge (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByRole("button", { name: "Cobrar", exact: true }).click();
    await shot(page, "sell-charge");
  });
});

// RF-US-06: «Escanear» on a computer with no phone connected: the code that connects one.
test("connect the phone (computer)", async ({ page }) => {
  test.skip(isPhone());
  await open(page, "/sell?celular=none", { ready: "Lo que lleva" });
  await page.getByRole("button", { name: "Escanear" }).click();
  await page.getByRole("button", { name: "Usar el celular" }).click();
  await page.getByText("No hay ningún celular conectado").waitFor();
  await shot(page, "sell-connect-phone", { mask: await countdown(page) });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openSell(page));

  test("finder with no results", async ({ page }) => {
    test.skip(isPhone());
    await search(page).fill("zzzz");
    await shot(page, "sell-finder-none");
  });

  test("customer with no results", async ({ page }) => {
    test.skip(isPhone());
    await openCustomer(page);
    await page.getByPlaceholder("Buscar por nombre").fill("zzzz");
    await shot(page, "sell-customer-none");
  });

  test("customer chosen", async ({ page }) => {
    test.skip(isPhone());
    await openCustomer(page);
    await page.getByRole("button", { name: /^Constructora Los Álamos/ }).click();
    await shot(page, "sell-customer-chosen");
  });

  // A product never sold has no price yet (RF-PR-03); a manual price far off goes to Anomalías.
  test("line without price and manual price far off", async ({ page }) => {
    await search(page).fill("suprabond");
    await page.getByRole("option", { name: /Suprabond/ }).click();
    await openManualPrice(page);
    await page.getByLabel("Precio por unidad").fill("30000");
    await page.getByRole("button", { name: "Usar este precio" }).click();
    if (isPhone())
      await page.getByRole("dialog", { name: "Renglón" }).getByRole("button", { name: "Cerrar" }).click();
    await shot(page, "sell-line-states");
  });

  test("charged", async ({ page }) => {
    if (isPhone()) await page.getByRole("button", { name: "Cobrar", exact: true }).click();
    await page.getByRole("button", { name: /^Cobrar \$/ }).click();
    await shot(page, "sell-confirm");
    await confirmCharge(page);
    await page.getByText("Cobrado").waitFor();
    await shot(page, "sell-charged");
  });
});

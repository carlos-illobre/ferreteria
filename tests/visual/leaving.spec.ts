// RF-GE-05 CU-01 (S11 NEW-7): the window at «Salir» when something is not saved, on the computer and on the phone. The mocks
// answer each charge as the address says (features/sell/mocks/api.ts).
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";
import { chargeSale } from "../e2e/confirmCharge";

const TITLE = "Falta guardar algo antes de salir";

const charge = async (page: Page): Promise<void> => {
  if (isPhone()) await page.getByRole("button", { name: "Cobrar", exact: true }).click();
  await chargeSale(page);
  // The next one starts on an empty sale.
  await expect(page.getByText("La venta está vacía")).toBeVisible();
};

const sellAgain = async (page: Page): Promise<void> => {
  await page.getByPlaceholder(/^Buscá un producto/).fill("cinta");
  await page
    .getByRole("option", { name: /Cinta aisladora/ })
    .first()
    .click();
  await page.keyboard.press("Escape");
  await charge(page);
};

const leave = async (page: Page): Promise<void> => {
  if (isPhone()) await page.getByRole("button", { name: "Más" }).last().click();
  else
    await page
      .getByRole("button", { name: /Usuario de prueba/ })
      .first()
      .click();
  await page.getByRole("menuitem", { name: /^Salir/ }).click();
};

const openSell = (page: Page, outcomes: string, mode: Mode = "light"): Promise<void> =>
  open(page, `/sell?charge=${outcomes}`, { mode, ready: "Lo que lleva" });

for (const mode of ["light", "dark"] as const)
  test(`a sale not saved, ${mode}`, async ({ page }) => {
    await openSell(page, "refused", mode);
    await charge(page);
    await leave(page);
    await page.getByText(TITLE).waitFor();
    await shot(page, "leaving-sale");
  });

for (const mode of ["light", "dark"] as const)
  test(`the three cases, ${mode}`, async ({ page }) => {
    await openSell(page, "refused,lost,silent", mode);
    await charge(page);
    await sellAgain(page);
    await sellAgain(page);
    await leave(page);
    await page.getByText("Esperando la respuesta del servidor…").waitFor();
    await shot(page, "leaving-cases");
  });

test("saving before leaving", async ({ page }) => {
  test.skip(isPhone());
  await openSell(page, "silent");
  await charge(page);
  await leave(page);
  await page.getByText("Guardando antes de salir").waitFor();
  await shot(page, "leaving-saving");
});

// S11 NEW-20: the usual notice, while nobody leaves.
for (const mode of ["light", "dark"] as const)
  test(`the notice of a sale that may have been saved, ${mode}`, async ({ page }) => {
    await openSell(page, "lost", mode);
    await charge(page);
    await page.clock.runFor(6000).catch(() => undefined);
    await page.getByText(/No sabemos si se guardó/).waitFor();
    await shot(page, "leaving-unsure-notice");
  });

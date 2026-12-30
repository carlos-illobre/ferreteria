// Visual tests (CU-25): how a computer gets into a cut, with a sale kept, through the screens.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { offlineServer, type OfflineServer } from "./offlineServer";
import { open, type Mode } from "./open";
import { chargeSale } from "../e2e/confirmCharge";

const openSell = async (page: Page, mode: Mode = "light"): Promise<OfflineServer> => {
  test.skip(isPhone(), "Only on the computer, for now (RF-SC-02)");
  const server = await offlineServer(page);
  await open(page, "/sell", { mode, ready: "Lo que lleva" });
  // The device has what it needs once its key and its copy are in.
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem("/|ferrebress-queue-key") !== null))
    .toBe(true);
  await page.waitForLoadState("networkidle");
  return server;
};
const charge = async (page: Page): Promise<void> => {
  await chargeSale(page);
  await expect(page.getByText("La venta está vacía")).toBeVisible();
};
const inCut = async (page: Page, mode?: Mode): Promise<OfflineServer> => {
  const server = await openSell(page, mode);
  await server.cut(true);
  await expect(page.getByText("Sin internet: seguí vendiendo.")).toBeVisible();
  return server;
};
// With one sale kept, its «Deshacer» over.
const withOneKept = async (page: Page, mode?: Mode): Promise<OfflineServer> => {
  const server = await inCut(page, mode);
  await charge(page);
  await expect(page.getByRole("button", { name: "1 venta guardada" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Deshacer" })).toHaveCount(0, { timeout: 15_000 });
  return server;
};
const plantDamaged = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const opening = indexedDB.open("ferrebress-queue");
        opening.onsuccess = () => {
          const writing = opening.result.transaction("entries", "readwrite");
          writing.objectStore("entries").put({ order: 900 });
          writing.oncomplete = () => resolve();
        };
      }),
  );
const leave = async (page: Page): Promise<void> => {
  await page
    .getByRole("button", { name: /Usuario de prueba/ })
    .first()
    .click();
  await page.getByRole("menuitem", { name: /^Salir/ }).click();
};

export const offlineSteps = { openSell, inCut, withOneKept, plantDamaged, leave };

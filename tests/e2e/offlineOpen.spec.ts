// RF-SC-04 RF-SC-06 RF-SC-10 RF-SC-21 CU-25 (ADR-0060 §2, §3, §7): with the function on in this device, Vender opens and prices
// without the server, for whoever was in; nobody else, and nobody after «Salir». With the service worker, as published.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { e2eNow } from "./e2eSession";
import { offlineComputer, type OfflineComputer } from "./offlineComputer";
import type { VersionsServer } from "./versionsServer";

test.slow();

const { search, kept, readyToCut, sellsCable } = offlineComputer;
let computer: OfflineComputer;
let site: VersionsServer;
let context: BrowserContext;
let page: Page;

test.beforeEach(async ({ browser }) => {
  computer = await offlineComputer.open(browser);
  ({ site, context, page } = computer);
});
test.afterEach(() => computer.close());

test("RF-SC-10: en un corte, recargar abre Vender con los precios de la compu; otra pestaña, sin su llave, no", async () => {
  await readyToCut(computer);
  await context.setOffline(true);
  await page.reload();
  await sellsCable(page);
  const other = await context.newPage();
  await other.goto(`${site.origin}/sell`);
  await expect(other.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect(search(other)).toHaveCount(0);
});

test("RF-SC-10: con el servidor caído (502), igual; al volver, sigue con lo del servidor", async () => {
  await readyToCut(computer);
  await context.route("**/api/**", (route) => route.fulfill({ status: 502, body: "Bad Gateway" }));
  await page.reload();
  await sellsCable(page);
  await context.unroute("**/api/**");
  const account = page.waitForResponse(
    (answer) => answer.url().endsWith("/api/login/account") && answer.ok(),
  );
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await account;
  await expect(page.getByRole("button", { name: /^Cobrar \$/ })).toBeVisible();
});

test("RF-SC-21 RNF-29: después de «Salir» sin internet, en esa compu no se vende", async () => {
  await readyToCut(computer);
  await context.setOffline(true);
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  await expect(page.getByText("Entrá con tu celular")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => kept(page, "halves")).toBe(0);
  expect(await kept(page, "copies")).toBe(0);
  await page.goto(`${site.origin}/sell`);
  await expect(search(page)).toHaveCount(0);
});

// Nobody is in: Ingreso, or the screen that could not load, but never Vender.
const doesNotOpen = async (): Promise<void> => {
  await page.goto(`${site.origin}/sell`);
  const instead = page.getByText("Entrá con tu celular").or(page.getByRole("button", { name: "Reintentar" }));
  await expect(instead.first()).toBeVisible({ timeout: 15_000 });
  await expect(search(page)).toHaveCount(0);
};

test("O-1: una sesión que el servidor ya rechazó no vuelve a abrir cortando internet", async () => {
  await readyToCut(computer);
  await context.clearCookies();
  await doesNotOpen();
  // The page may still be going to Ingreso.
  await expect.poll(() => kept(page, "copies").catch(() => -1)).toBe(0);
  await context.setOffline(true);
  await doesNotOpen();
});

test("O-2: pasadas las 12 horas sin el servidor, la copia no abre", async () => {
  await readyToCut(computer);
  await context.setOffline(true);
  // The page closes and is put back three days later: while it is open, its stopwatch counts, not the clock.
  await page.goto("about:blank");
  await page.clock.setFixedTime(new Date(Date.parse(e2eNow) + 3 * 24 * 60 * 60 * 1000));
  await doesNotOpen();
});

test("O-3: con Vender abierto, pasadas las 12 horas se cierra solo; al volver el servidor, la venta sigue ahí", async () => {
  await readyToCut(computer);
  await context.setOffline(true);
  await sellsCable(page);
  await page.clock.setFixedTime(new Date(new Date(e2eNow).getTime() + 13 * 3_600_000));
  // It looks once a minute.
  await expect(page.getByText("No se pudo cargar")).toBeVisible({ timeout: 65_000 });
  await context.setOffline(false);
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await expect(page.getByRole("button", { name: /^Cobrar \$/ })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Cable unipolar/).first()).toBeVisible();
});

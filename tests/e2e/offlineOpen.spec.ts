// RF-SC-04 RF-SC-06 RF-SC-10 RF-SC-21 CU-25 (ADR-0060 §2, §3, §7): with the function on in this device, Vender opens and prices
// without the server, for whoever was in; nobody else, and nobody after «Salir». With the service worker, as published.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { e2eNow, e2eOfflineSellerToken } from "./e2eSession";
import { signedIn } from "./signedIn";
import { versionsServer, type VersionsServer } from "./versionsServer";

test.slow();

let site: VersionsServer;
let context: BrowserContext;
let page: Page;

test.beforeEach(async ({ browser }) => {
  site = await versionsServer();
  site.publish();
  context = await browser.newContext({ serviceWorkers: "allow", locale: "es-AR" });
  await context.addInitScript(() => localStorage.setItem("/|ferrebress-offline", "on"));
  page = await context.newPage();
});
test.afterEach(async () => {
  await context.close();
  await site.close();
});

const search = (tab: Page) => tab.getByPlaceholder(/^Buscá un producto/);

// Something is kept in this store of the device's database.
const hasKept = (store: string): Promise<boolean> =>
  page.evaluate(
    (name) =>
      new Promise<boolean>((resolve) => {
        const opening = indexedDB.open("ferrebress-queue");
        opening.onsuccess = () => {
          const db = opening.result;
          if (!db.objectStoreNames.contains(name)) return resolve(false);
          const count = db.transaction(name).objectStore(name).count();
          count.onsuccess = () => {
            db.close();
            resolve(count.result > 0);
          };
        };
      }),
    store,
  );

// Vender, once the service worker answers and the device has all it needs to go on by itself.
const readyToCut = async (): Promise<void> => {
  await signedIn(page, `${site.origin}/sell`, e2eOfflineSellerToken);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await expect(search(page)).toBeVisible();
  await expect.poll(() => hasKept("copies"), { timeout: 20_000 }).toBe(true);
  await search(page).fill("cable");
  await expect(page.getByRole("option", { name: /Cable unipolar/ }).first()).toBeVisible();
};

const sellsCable = async (tab: Page): Promise<void> => {
  await search(tab).fill("cable");
  await tab
    .getByRole("option", { name: /Cable unipolar/ })
    .first()
    .click();
  // Never sold: its markup is chosen, and the price comes from the cost this device has.
  await tab.getByRole("radio", { name: "200%" }).click();
  await expect(tab.getByRole("button", { name: /^Cobrar \$/ })).toBeVisible();
};

test("RF-SC-10: en un corte, recargar abre Vender con los precios de la compu; otra pestaña, sin su llave, no", async () => {
  await readyToCut();
  await context.setOffline(true);
  await page.reload();
  await sellsCable(page);
  const other = await context.newPage();
  await other.goto(`${site.origin}/sell`);
  await expect(other.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect(search(other)).toHaveCount(0);
});

test("RF-SC-10: con el servidor caído (502), igual; al volver, sigue con lo del servidor", async () => {
  await readyToCut();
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
  await readyToCut();
  await context.setOffline(true);
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  await expect(page.getByText("Entrá con tu celular")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => hasKept("halves")).toBe(false);
  expect(await hasKept("copies")).toBe(false);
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
  await readyToCut();
  await context.clearCookies();
  await doesNotOpen();
  await expect.poll(() => hasKept("copies")).toBe(false);
  await context.setOffline(true);
  await doesNotOpen();
});

test("O-2: pasadas las 12 horas sin el servidor, la copia no abre", async () => {
  await readyToCut();
  await context.setOffline(true);
  // The page closes and is put back three days later: while it is open, its stopwatch counts, not the clock.
  await page.goto("about:blank");
  await page.clock.setFixedTime(new Date(Date.parse(e2eNow) + 3 * 24 * 60 * 60 * 1000));
  await doesNotOpen();
});

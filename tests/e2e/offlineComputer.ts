// End-to-end tests (CU-25, ADR-0060): a computer that can go on without internet, as published: its service worker, its database
// and the function switched on in it. Each test has its own, on the tests' real server.
import { expect, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { e2eOfflineSellerToken } from "./e2eSession";
import { chooseOffline } from "./offlineChoice";
import { signedIn } from "./signedIn";
import { versionsServer, type VersionsServer } from "./versionsServer";
import { chargeSale } from "./confirmCharge";
import { chooseMarkup } from "./markupSteps";

export interface OfflineComputer {
  site: VersionsServer;
  context: BrowserContext;
  page: Page;
  close: () => Promise<void>;
}

const open = async (browser: Browser): Promise<OfflineComputer> => {
  await chooseOffline(true);
  const site = await versionsServer();
  site.publish();
  const context = await browser.newContext({ serviceWorkers: "allow", locale: "es-AR" });
  const page = await context.newPage();
  const close = async (): Promise<void> => {
    await context.close();
    await site.close();
    await chooseOffline(false);
  };
  return { site, context, page, close };
};

const search = (page: Page): Locator => page.getByPlaceholder(/^Buscá un producto/);

// How many things this store of the device's database has.
const kept = (page: Page, store: string): Promise<number> =>
  page.evaluate(
    (name) =>
      new Promise<number>((resolve) => {
        const opening = indexedDB.open("ferrebress-queue");
        opening.onsuccess = () => {
          const db = opening.result;
          if (!db.objectStoreNames.contains(name)) return resolve(0);
          const count = db.transaction(name).objectStore(name).count();
          count.onsuccess = () => {
            db.close();
            resolve(count.result);
          };
        };
      }),
    store,
  );

// This tab's half of the key: each tab asks for its own, and without it nothing can be kept in a cut (RF-SC-07). The copy is one
// for the whole browser: with another tab open it is there before.
const hasKey = (page: Page): Promise<boolean> =>
  page.evaluate(() => sessionStorage.getItem("/|ferrebress-queue-key") !== null);

// Vender, once the service worker answers and the tab has all it needs to go on by itself.
const readyToCut = async ({ site, page }: OfflineComputer, token = e2eOfflineSellerToken): Promise<void> => {
  await signedIn(page, `${site.origin}/sell`, token);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await expect(search(page)).toBeVisible();
  await expect.poll(() => hasKey(page), { timeout: 20_000 }).toBe(true);
  await expect.poll(() => kept(page, "copies"), { timeout: 20_000 }).toBeGreaterThan(0);
  await search(page).fill("cable");
  await expect(page.getByRole("option", { name: /Cable unipolar/ }).first()).toBeVisible();
};

const sellsCable = async (page: Page): Promise<void> => {
  await search(page).fill("cable");
  await page
    .getByRole("option", { name: /Cable unipolar/ })
    .first()
    .click();
  // Its markup is chosen, and the price comes from the cost this device has.
  await chooseMarkup(page, 200);
  await expect(page.getByRole("button", { name: /^Cobrar \$/ })).toBeEnabled();
};

// Until this one is on the disk: only then is the screen free. «Cobrado» alone may be the one before's, still on the screen.
const charges = async (page: Page): Promise<void> => {
  await sellsCable(page);
  await chargeSale(page);
  await expect(page.getByText("La venta está vacía")).toBeVisible();
  await expect(page.getByText(/^Cobrado · \$/).last()).toBeVisible();
};

// The sales of the day the server has, by their id.
const sold = (page: Page): Promise<string[]> =>
  page.evaluate(async () => {
    const { day } = (await (await fetch("/api/sales/sales")).json()) as { day: { sales: { id: string }[] } };
    return day.sales.map(({ id }) => id);
  });

export const offlineComputer = { open, search, kept, readyToCut, sellsCable, charges, sold };

// ADR-0036 §4 §6 (S11 NEW-21): the kept files someone changed do not run either while one version takes the place of another,
// and from the page nobody puts another service worker in its place.
import { expect, test, type BrowserContext } from "@playwright/test";
import { phoneContext } from "./phoneContext";
import { plantedFiles } from "./plantedFiles";
import { versionsServer, type VersionsServer } from "./versionsServer";

const { inCharge, plant, entry, entryOf, isPlanted } = plantedFiles;
let site: VersionsServer;
let context: BrowserContext;
test.beforeEach(async ({ browser }) => {
  context = await phoneContext(browser, { serviceWorkers: "allow" });
});
test.afterEach(async () => {
  await context.close();
  await site.close();
});

for (const legacy of ["app", "build"] as const)
  test(`NEW-21: el service worker de antes («${legacy}-…»), que servía sin revisar, se reemplaza sin cerrar las páginas y con él se va lo cambiado`, async () => {
    site = await versionsServer({ legacy });
    const left = await context.newPage();
    await inCharge(left, site.origin);
    await plant(left, { pattern: entry });
    site.publish();
    // The old one still answers this opening, and the new one takes over.
    const first = await context.newPage();
    await first.goto(`${site.origin}/`);
    const isTakenOver = (): Promise<string[]> => first.evaluate(async () => caches.keys());
    await first.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
    await expect
      .poll(isTakenOver, { timeout: 20_000 })
      .toEqual([expect.stringMatching(/^checked-[0-9a-f]{12}$/)]);
    const next = await context.newPage();
    await next.goto(`${site.origin}/`);
    await expect(next.getByText("Iniciá sesión")).toBeVisible();
    expect(await isPlanted(next)).toBe(false);
    expect(await entryOf(next)).not.toContain("-older.js");
  });

test("NEW-21: con una versión nueva esperando, lo que se cambie de ella tampoco corre", async () => {
  site = await versionsServer();
  const open = await context.newPage();
  await inCharge(open, site.origin);
  site.publish();
  await open.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
  const isWaiting = (): Promise<boolean> =>
    open.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting));
  await expect.poll(isWaiting, { timeout: 20_000 }).toBe(true);
  expect(await plant(open, { pattern: entry })).toBe(2);
  // The older worker is in charge, and the page is of the version published.
  const next = await context.newPage();
  await next.goto(`${site.origin}/`);
  await expect(next.getByText("Iniciá sesión")).toBeVisible();
  expect(await entryOf(next)).not.toContain("-older.js");
  expect(await isPlanted(next)).toBe(false);
});

test("NEW-21: desde la página no se puede poner otro service worker; sin él, los archivos vienen del sitio", async () => {
  site = await versionsServer();
  site.publish();
  const page = await context.newPage();
  await inCharge(page, site.origin);
  await plant(page, { pattern: String.raw`\.(js|html)$` });
  const refused = await page.evaluate(async () => {
    const code = "addEventListener('fetch', (event) => event.respondWith(new Response('mine')))";
    const own = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    const tries = [own, `data:text/javascript,${encodeURIComponent(code)}`, "/api/health", "/mine.js"];
    const register = async (address: string): Promise<boolean> =>
      navigator.serviceWorker.register(address).then(
        () => false,
        () => true,
      );
    return Promise.all(tries.map(register));
  });
  expect(refused).toEqual([true, true, true, true]);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.unregister());
  await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  expect(await isPlanted(page)).toBe(false);
  expect(await page.content()).not.toContain("planted");
});

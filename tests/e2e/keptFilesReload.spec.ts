// ADR-0036 §6 (S11 R-1): a wrong file the browser was told to keep for a year does not leave the app blank: what does not
// match is asked for once more, past the browser's own cache, and only once.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { phoneContext } from "./phoneContext";
import { plantedFiles } from "./plantedFiles";
import { versionsServer, type VersionsServer } from "./versionsServer";

let site: VersionsServer;
let context: BrowserContext;
let page: Page;
test.beforeEach(async ({ browser }) => {
  site = await versionsServer();
  context = await phoneContext(browser, { serviceWorkers: "allow" });
  page = await context.newPage();
});
test.afterEach(async () => {
  await context.close();
  await site.close();
});

// The browser's own cache, not the service worker's.
const clearBrowserCache = async (): Promise<void> => {
  const session = await context.newCDPSession(page);
  await session.send("Network.clearBrowserCache");
  await session.detach();
};

// How many files are kept, and how many of them are the site's broken ones.
const kept = async (): Promise<{ all: number; broken: number }> =>
  page.evaluate(async () => {
    const [name = ""] = await caches.keys();
    const answers = await (await caches.open(name)).matchAll();
    const texts = await Promise.all(answers.map(async (answer) => answer.text()));
    return { all: texts.length, broken: texts.filter((text) => text === "/* broken */").length };
  });

const opensWithoutNetwork = async (): Promise<void> => {
  await context.setOffline(true);
  await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
};

test("R-1: con un archivo equivocado en la caché del navegador, la aplicación abre y lo guardado se repone; mientras el sitio lo da mal, no se pide sin fin", async () => {
  site.publish();
  await plantedFiles.inCharge(page, site.origin);
  const { all } = await kept();
  await page.evaluate(async () => {
    const [name = ""] = await caches.keys();
    const cache = await caches.open(name);
    for (const file of await cache.keys()) await cache.delete(file);
  });
  await clearBrowserCache();
  site.breakFiles(true);
  site.takeAsked();
  await page.goto(`${site.origin}/`);
  // Only the page can be put back; the round is over once nothing more is asked for.
  await expect.poll(kept).toEqual({ all: 1, broken: 0 });
  const asked: string[] = [];
  const isQuiet = async (): Promise<boolean> => {
    await page.waitForTimeout(1500);
    const now = site.takeAsked();
    asked.push(...now);
    return now.length === 0;
  };
  await expect.poll(isQuiet, { timeout: 20_000 }).toBe(true);
  // At most, what the page asks for and the round that puts everything back, each once more.
  const times = asked.map((file) => asked.filter((one) => one === file).length);
  expect(Math.max(...times)).toBeLessThanOrEqual(4);

  site.breakFiles(false);
  await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  await expect.poll(kept, { timeout: 20_000 }).toEqual({ all, broken: 0 });
  await opensWithoutNetwork();
});

test("R-1: una versión nueva se instala aunque el navegador tenga equivocado uno de sus archivos", async () => {
  await plantedFiles.inCharge(page, site.origin);
  site.publish();
  site.breakFiles(true);
  // The published page, with its files broken, which the browser keeps.
  await page.goto(`${site.origin}/`);
  await expect.poll(() => site.takeAsked().some((file) => file.startsWith("/assets/index-"))).toBe(true);
  await page.waitForTimeout(1000);
  site.breakFiles(false);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
  const isInstalled = (): Promise<boolean> =>
    page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting));
  await expect.poll(isInstalled, { timeout: 20_000 }).toBe(true);
  // In another tab: this one still has the wrong file in memory.
  const next = await context.newPage();
  await next.goto(`${site.origin}/`);
  await expect(next.getByText("Iniciá sesión")).toBeVisible();
});

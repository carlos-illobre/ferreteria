// ADR-0036 §6 RF-AN-05: the kept files that are missing or changed are put back at the next opening with network, also the
// page and the files no screen asked for: opening without network works again.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { phoneContext } from "./phoneContext";
import { plantedFiles } from "./plantedFiles";
import { signedIn } from "./signedIn";
import { versionsServer, type VersionsServer } from "./versionsServer";

const { inCharge, plant } = plantedFiles;
let site: VersionsServer;
let context: BrowserContext;
let page: Page;
test.beforeEach(async ({ browser }) => {
  site = await versionsServer();
  site.publish();
  context = await phoneContext(browser, { serviceWorkers: "allow" });
  page = await context.newPage();
  await inCharge(page, site.origin);
});
test.afterEach(async () => {
  await context.close();
  await site.close();
});

const opensWithoutNetwork = async (): Promise<void> => {
  await context.setOffline(true);
  const answer = await page.goto(`${site.origin}/`);
  expect(answer?.fromServiceWorker()).toBe(true);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
};

// How many files are kept, and how many of them someone changed.
const kept = async (): Promise<{ all: number; changed: number }> =>
  page.evaluate(async () => {
    const [name = ""] = await caches.keys();
    const cache = await caches.open(name);
    const texts = await Promise.all((await cache.matchAll()).map(async (answer) => answer.text()));
    const isChanged = (text: string): boolean => /^(window\.planted = |\/\* planted)/.test(text);
    return { all: texts.length, changed: texts.filter(isChanged).length };
  });

test("ADR-0036 §6 RF-AN-05: la página guardada que alguien cambió se repone al abrir con conexión, y queda en Anomalías", async () => {
  expect(await plant(page, { pattern: String.raw`/index\.html$` })).toBe(1);
  const report = page.waitForRequest((request) => request.url().endsWith("/api/anomalies/screenError"));
  await signedIn(page, `${site.origin}/orders`);
  expect((await report).postDataJSON()).toMatchObject({
    name: "ChangedFile",
    frames: [{ fn: "index.html" }],
  });
  await expect.poll(async () => (await kept()).changed).toBe(0);
  await context.clearCookies();
  await opensWithoutNetwork();
});

for (const [what, isGone] of [
  ["se borró entero", (): boolean => true],
  ["se borró por la mitad", (at: number): boolean => at % 2 === 0],
] as const)
  test(`ADR-0036 §6: lo guardado que ${what} se repone al abrir con conexión, también lo que ninguna pantalla pidió`, async () => {
    const { all } = await kept();
    expect(all).toBeGreaterThan(100);
    const gone = Array.from({ length: all }, (_, at) => at).filter((at) => at === all - 1 || isGone(at));
    await page.evaluate(async (places) => {
      const [name = ""] = await caches.keys();
      const cache = await caches.open(name);
      const files = await cache.keys();
      for (const at of places) await cache.delete(files[at] as Request);
    }, gone);
    expect((await kept()).all).toBe(all - gone.length);
    await page.goto(`${site.origin}/`);
    await expect.poll(kept, { timeout: 20_000 }).toEqual({ all, changed: 0 });
    await opensWithoutNetwork();
  });

test("ADR-0036 §6: todos los archivos cambiados se reponen con abrir una vez con conexión", async () => {
  const { all } = await kept();
  expect(await plant(page, { pattern: "." })).toBe(all);
  await page.goto(`${site.origin}/`);
  await expect.poll(kept, { timeout: 20_000 }).toEqual({ all, changed: 0 });
  await opensWithoutNetwork();
});

test("ADR-0036 §6: con lo guardado bien, abrir con conexión no pide nada de más", async () => {
  const asked: string[] = [];
  context.on("request", (request) => {
    if (request.serviceWorker()) asked.push(new URL(request.url()).pathname);
  });
  await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  await page.waitForTimeout(500);
  expect(asked).toEqual(["/"]);
});

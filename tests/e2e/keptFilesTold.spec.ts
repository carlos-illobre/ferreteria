// ADR-0036 §6 RF-AN-05 (S11 NEW-21): Anomalías hears of the changed files also when the page that found them is gone before
// it could tell: the next page someone signed in opens does.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { phoneContext } from "./phoneContext";
import { plantedFiles } from "./plantedFiles";
import { signedIn } from "./signedIn";
import { versionsServer, type VersionsServer } from "./versionsServer";

const { inCharge, plant, entryOf } = plantedFiles;
let site: VersionsServer;
let context: BrowserContext;
let page: Page;
let entry: string;
test.beforeEach(async ({ browser }) => {
  site = await versionsServer();
  site.publish();
  context = await phoneContext(browser, { serviceWorkers: "allow" });
  page = await context.newPage();
  await inCharge(page, site.origin);
  entry = await entryOf(page);
  // A page without the app: nothing asks for the files while they are changed.
  await page.goto(`${site.origin}/LICENSES.txt`);
  expect(await plant(page, { pattern: String.raw`\.(js|css)$` })).toBeGreaterThan(100);
});
test.afterEach(async () => {
  await context.close();
  await site.close();
});

// The person who comes next.
const isToldByNext = async (path: string): Promise<void> => {
  const next = await context.newPage();
  const report = next.waitForRequest((request) => request.url().endsWith("/api/anomalies/screenError"));
  await signedIn(next, `${site.origin}${path}`);
  const told = await report;
  expect(told.postDataJSON()).toMatchObject({ name: "ChangedFile" });
  expect(await (await told.response())?.json()).toEqual({ kept: true });
};

test("NEW-21 RF-AN-05: mientras se repone lo que encontró una página que ya se cerró, la siguiente también lo avisa", async () => {
  await context.route("**/assets/**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    await route.continue();
  });
  await page.evaluate(async (file) => void (await fetch(file)), entry);
  await page.close();
  await isToldByNext("/customers");
});

test("NEW-21 RF-AN-05: lo que encontró Ingreso, cerrado sin que nadie entrara, se avisa cuando alguien entra", async () => {
  const signIn = await context.newPage();
  await signIn.goto(`${site.origin}/`);
  await expect(signIn.getByText("Iniciá sesión")).toBeVisible();
  // Every file is put back: the next page finds none changed.
  const changed = (): Promise<number> =>
    signIn.evaluate(async () => {
      const cache = await caches.open((await caches.keys())[0] ?? "");
      const texts = await Promise.all((await cache.matchAll()).map(async (answer) => answer.text()));
      return texts.filter((text) => /^(window\.planted = |\/\* planted)/.test(text)).length;
    });
  await expect.poll(changed, { timeout: 20_000 }).toBe(0);
  await signIn.close();
  await isToldByNext("/orders");
});

test("RF-AN-05 (S11 C-1): una lista inventada en el navegador no calla el aviso", async () => {
  await page.evaluate(() => {
    const junk = Array.from({ length: 100 }, (_, at) => `${at}${"\u0001".repeat(78)}`);
    localStorage.setItem("/|ferrebress-changed-files", junk.join("\n"));
  });
  await isToldByNext("/orders");
});

// ADR-0036 §6 RF-AN-05 (S11 NEW-21): whoever sits at the shop's browser can rewrite, from its console, the files of the app
// that it keeps. None of that ever runs in the next person's page: the service worker serves only the build's own bytes,
// with the build's own headers, and asks the site for the rest.
import { expect, test, type BrowserContext } from "@playwright/test";
import { e2eProcessesViewToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { plantedFiles } from "./plantedFiles";
import { signedIn } from "./signedIn";
import { versionsServer, type VersionsServer } from "./versionsServer";

const { inCharge, plant, entryOf, isPlanted } = plantedFiles;
let site: VersionsServer;
let context: BrowserContext;
test.beforeEach(async ({ browser }) => {
  context = await phoneContext(browser, { serviceWorkers: "allow" });
});
test.afterEach(async () => {
  await context.close();
  await site.close();
});

test("NEW-21 RF-AN-05: un archivo cambiado desde la consola no corre en la página de la próxima persona; se vuelve a guardar bien y queda en Anomalías", async () => {
  site = await versionsServer();
  site.publish();
  const page = await context.newPage();
  await inCharge(page, site.origin);
  await signedIn(page, `${site.origin}/processes`, e2eProcessesViewToken);
  // From a page without the app: the app's own would go on asking for its files, find the first ones changed and tell it.
  await page.goto(`${site.origin}/LICENSES.txt`);
  expect(await plant(page, { pattern: String.raw`\.(js|css)$` })).toBeGreaterThan(100);
  await page.close();

  const next = await context.newPage();
  const report = next.waitForRequest((request) => request.url().endsWith("/api/anomalies/screenError"));
  await signedIn(next, `${site.origin}/customers`);
  await expect(next.getByRole("navigation", { name: "Menú" })).toBeVisible();
  expect((await report).postDataJSON()).toMatchObject({ name: "ChangedFile", screen: "/customers" });
  expect((await (await report).response())?.status()).toBe(200);
  await expect(next.getByRole("alert")).toHaveCount(0);
  expect(await isPlanted(next)).toBe(false);
  const entryFile = await entryOf(next);
  // Every file it has asked for is the build's again in the cache: the next opening works without network.
  const isEntryKeptWell = (): Promise<boolean> =>
    next.evaluate(
      async (file) => (await (await caches.match(file))?.text())?.includes("window.planted") === false,
      new URL(entryFile).pathname,
    );
  await expect.poll(isEntryKeptWell).toBe(true);
  // The other screens' files too, loaded apart. (Its report stays in Anomalías: not on the screens of screenError.spec.ts.)
  await next.goto(`${site.origin}/orders`);
  await expect(next.getByRole("navigation", { name: "Menú" })).toBeVisible();
  expect(await isPlanted(next)).toBe(false);
});

test("NEW-21: sin conexión, la página guardada abre con la CSP del sitio, y no con los encabezados cambiados", async () => {
  site = await versionsServer();
  site.publish();
  const page = await context.newPage();
  await inCharge(page, site.origin);
  // The right bytes, with a header that would take the page elsewhere and without the CSP.
  expect(
    await plant(page, {
      pattern: String.raw`/index\.html$`,
      headers: {
        "Content-Type": "text/html; charset=utf-16",
        Refresh: "0; url=/LICENSES.txt",
      },
    }),
  ).toBe(1);
  await plant(page, { pattern: String.raw`\.css$`, headers: { "Content-Type": "text/plain" } });
  await plant(page, { pattern: String.raw`/assets/.*\.js$`, headers: { "Content-Type": "text/plain" } });
  await context.setOffline(true);
  const answer = await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  expect(answer?.fromServiceWorker()).toBe(true);
  const { refresh, ...headers } = answer?.headers() ?? {};
  expect(headers["content-type"]).toBe("text/html; charset=utf-8");
  expect(headers["content-security-policy"]).toContain("script-src 'self'");
  expect(refresh).toBeUndefined();
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.planted = true";
    document.body.append(script);
  });
  expect(await isPlanted(page)).toBe(false);
  await expect(page).toHaveURL(`${site.origin}/`);
});

test("NEW-21: tampoco valen los encabezados cambiados en la respuesta del sitio, como puede hacer la consola", async () => {
  site = await versionsServer();
  site.publish();
  const page = await context.newPage();
  // Not in charge of this page yet: what it asks for goes to the site, and the console changes it on its way.
  await page.goto(`${site.origin}/`);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  const file = new URL(await entryOf(page)).pathname;
  await page.route(/\?mine$/, async (route) => {
    const response = await route.fetch();
    const headers = { "Content-Type": "text/plain", Refresh: "0; url=/LICENSES.txt" };
    await route.fulfill({ body: await response.body(), headers });
  });
  const kinds = await page.evaluate(async (script) => {
    const cache = await caches.open((await caches.keys())[0] ?? "");
    const change = async (address: string): Promise<string> => {
      const answer = await fetch(`${address}?mine`, { cache: "reload" });
      const kind = `${answer.type} ${answer.headers.get("refresh") ?? ""}`;
      await cache.put(address, answer);
      return kind;
    };
    return [await change("/index.html"), await change(script)];
  }, file);
  expect(kinds).toEqual(["basic 0; url=/LICENSES.txt", "basic 0; url=/LICENSES.txt"]);
  await context.setOffline(true);
  const answer = await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  const headers = answer?.headers() ?? {};
  expect(headers["refresh"]).toBeUndefined();
  expect(headers["content-security-policy"]).toContain("script-src 'self'");
});

test("NEW-21: una página guardada y cambiada no se muestra nunca: con mala señal espera al sitio, y sin conexión no abre", async () => {
  site = await versionsServer();
  site.publish();
  const page = await context.newPage();
  await inCharge(page, site.origin);
  expect(await plant(page, { pattern: String.raw`/index\.html$` })).toBe(1);
  site.slowPages(2500);
  await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  expect(await page.content()).not.toContain("planted");
  site.slowPages(0);
  // It is kept again in the background: changed once more, now without network.
  await expect.poll(() => plant(page, { pattern: String.raw`/index\.html$` })).toBe(1);
  await context.setOffline(true);
  await expect(page.goto(`${site.origin}/`)).rejects.toThrow(/ERR_/);
});

test("NEW-21: otra caché con el mismo nombre, un archivo que no es de la aplicación y los de otras versiones no se sirven", async () => {
  site = await versionsServer();
  site.publish();
  const page = await context.newPage();
  await inCharge(page, site.origin);
  const file = await entryOf(page);
  await page.evaluate(async (address) => {
    const [name = ""] = await caches.keys();
    await caches.delete(name);
    const headers = { "Content-Type": "text/javascript" };
    for (const one of ["0", name, "checked-000000000000"]) {
      const cache = await caches.open(one);
      for (const at of [address, "/assets/mine-Ab12Cd34.js", "/sw.js", "/constructor", "/"])
        await cache.put(at, new Response("window.planted = true", { headers }));
    }
  }, file);
  await page.goto(`${site.origin}/`);
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  expect(await isPlanted(page)).toBe(false);
  const answers = await page.evaluate(
    async (all) => Promise.all(all.map(async (one) => (await (await fetch(one)).text()).slice(0, 14))),
    [file, "/assets/mine-Ab12Cd34.js", "/sw.js", "/constructor", "/"],
  );
  expect(answers).not.toContain("window.planted");
});

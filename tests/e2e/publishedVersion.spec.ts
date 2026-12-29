// ADR-0036 §4 RF-US-02 RNF-17: with the app's service worker on, what opens is the published version, whatever the phone
// had kept and however many pages of it are open: the link of a computer's QR above all, which an older version does not
// know. A page already open goes on with its own code. With a bad signal, or without any, the app still opens at once.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { e2eNow } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { versionsServer, type VersionsServer } from "./versionsServer";

let site: VersionsServer;
test.afterEach(() => site.close());

const entryOf = (page: Page): Promise<string> =>
  page.evaluate(() => document.querySelector<HTMLScriptElement>("script[src*='/assets/index-']")?.src ?? "");
const cached = (page: Page): Promise<string[]> => page.evaluate(async () => caches.keys());

// A phone that has used the older version, with its worker in charge and a page of it still open.
const usedBefore = async (page: Page): Promise<void> => {
  await page.goto(`${site.origin}/`);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  expect(await entryOf(page)).toContain("-older.js");
};

const openLink = async (context: BrowserContext, link: string): Promise<Page> => {
  const page = await context.newPage();
  await page.goto(`${site.origin}/${link.slice(link.indexOf("#"))}`);
  return page;
};

test("ADR-0036 §4 RF-US-02: con la versión vieja guardada y abierta en el celular, y mala señal, el enlace del QR abre la publicada y entran la compu y el celular", async ({
  page: computer,
  browser,
}) => {
  // Six pages, each as slow as a bad signal.
  test.slow();
  site = await versionsServer();
  const phone = await phoneWithFingerprint(browser, { serviceWorkers: "allow" });
  await usedBefore(phone);
  await phone.goto(`${site.origin}/sell`);
  await expect(phone).toHaveURL(/\/sell$/);
  site.publish();
  site.slowPages(1500);
  await computer.clock.setFixedTime(new Date(e2eNow));
  const next = nextCode(computer);
  await computer.goto(`${site.origin}/`);
  // The link opens in the app already open there, on another of its screens.
  await phone.goto(await next);
  await expect(phone.getByText("Listo: la compu ya entró")).toBeVisible();
  // Each loads one page more once in, as slow as the others.
  for (const device of [computer, phone]) await expect(device).toHaveURL(/\/sell$/, { timeout: 15_000 });
  // The older one does not know the link; loaded again once in (S11 NEW-22), it is still the published one.
  await phone.getByRole("heading", { name: "Vender", level: 1 }).waitFor({ timeout: 15_000 });
  expect(await entryOf(phone)).not.toContain("-older.js");
  await phone.context().close();
});

test("ADR-0036 §4 RF-US-02: un celular que todavía tiene el service worker de antes se pone al día solo, sin cerrar nada, desde la vez siguiente", async ({
  browser,
}) => {
  site = await versionsServer({ legacy: "app" });
  const context = await phoneContext(browser, { serviceWorkers: "allow" });
  const open = await context.newPage();
  await usedBefore(open);
  site.publish();
  // The owner's failure: the old worker answers with the app it had, which knows nothing of the link.
  const first = await openLink(context, "#qr=AbCdEfGhIjKlMnOpQrSt-_");
  await expect(first.getByText("Iniciá sesión")).toBeVisible();
  expect(await entryOf(first)).toContain("-older.js");
  await expect(first).toHaveURL(/#qr=/);
  await expect.poll(async () => (await cached(first)).length).toBe(2);
  // It installs in the background, and then it is in charge.
  const isTakenOver = (): Promise<boolean> =>
    first.evaluate(async () => {
      const { installing, waiting, active } = (await navigator.serviceWorker.getRegistration()) ?? {};
      return !installing && !waiting && active?.state === "activated";
    });
  await expect.poll(isTakenOver, { timeout: 20_000 }).toBe(true);
  // With both pages of the older version still open.
  const second = await openLink(context, "#qr=AbCdEfGhIjKlMnOpQrSt-_");
  await expect(second.getByText("Ese código ya no sirve.")).toBeVisible();
  expect(await entryOf(second)).not.toContain("-older.js");
  await context.close();
});

test("ADR-0036 §3 §4 RNF-17: sin señal o con mala señal la aplicación abre igual con lo guardado; una página vieja abierta sigue con sus archivos", async ({
  browser,
}) => {
  site = await versionsServer();
  const context = await phoneContext(browser, { serviceWorkers: "allow" });
  const open = await context.newPage();
  await usedBefore(open);
  site.publish();
  const updated = await context.newPage();
  await updated.goto(`${site.origin}/`);
  expect(await entryOf(updated)).not.toContain("-older.js");
  await expect.poll(async () => (await cached(updated)).length).toBe(2);
  // The older page's file, which the site no longer has, is still there for it.
  const kept = await open.evaluate(async (file) => (await fetch(file)).status, await entryOf(open));
  expect(kept).toBe(200);
  expect(await entryOf(open)).toContain("-older.js");
  site.slowPages(20_000);
  const started = Date.now();
  await updated.goto(`${site.origin}/`);
  await expect(updated.getByText("Iniciá sesión")).toBeVisible();
  expect(Date.now() - started).toBeLessThan(6000);
  await context.setOffline(true);
  await updated.goto(`${site.origin}/`);
  await expect(updated.getByText("Iniciá sesión")).toBeVisible();
  await context.close();
});

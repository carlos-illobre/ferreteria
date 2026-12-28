// End-to-end tests (ADR-0036 §6, S11 NEW-21): what someone at the shop's browser does from its console to the app's files it
// keeps, and what the next page shows of it.
import { expect, type Page } from "@playwright/test";

declare global {
  interface Window {
    planted?: boolean;
  }
}

// The site's Ingreso on a phone, with its service worker in charge.
const inCharge = async (page: Page, origin: string): Promise<void> => {
  await page.goto(`${origin}/`);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByText("Iniciá sesión")).toBeVisible();
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
};

interface Planting {
  pattern: string;
  // Given, the file keeps its bytes and only its headers change.
  headers?: Record<string, string>;
}

// In every cache, each file whose address matches gets their code before its own; answers how many.
const plant = async (page: Page, planting: Planting): Promise<number> =>
  page.evaluate(async ({ pattern, headers }) => {
    const mine = (url: string): string =>
      url.endsWith(".js") ? "window.planted = true;\n" : "/* planted */\n";
    const change = async (cache: Cache, request: Request): Promise<void> => {
      const answer = (await cache.match(request)) as Response;
      const text = (headers ? "" : mine(request.url)) + (await answer.text());
      await cache.put(request, new Response(text, { headers: headers ?? answer.headers }));
    };
    const changeIn = async (name: string): Promise<number> => {
      const cache = await caches.open(name);
      const found = (await cache.keys()).filter(({ url }) => new RegExp(pattern).test(url));
      for (const request of found) await change(cache, request);
      return found.length;
    };
    let changed = 0;
    for (const name of await caches.keys()) changed += await changeIn(name);
    return changed;
  }, planting);

export const plantedFiles = {
  inCharge,
  plant,
  // The app's first file, by its address.
  entry: String.raw`/assets/index-[^/]*\.js$`,
  entryOf: (page: Page): Promise<string> =>
    page.evaluate(
      () => document.querySelector<HTMLScriptElement>("script[src*='/assets/index-']")?.src ?? "",
    ),
  // Whether their code ran in this page.
  isPlanted: (page: Page): Promise<boolean> => page.evaluate(() => Boolean(window.planted)),
};

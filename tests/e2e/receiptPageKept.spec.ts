// RF-RS-70 ADR-0063: with the app's service worker already on the phone, the page of the receipts is still not the app, and neither its address nor its files stay in the browser.
import { expect, test } from "@playwright/test";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";
import { e2ePhoneToken } from "./e2eSession";

const secret = "ab".repeat(20);

test("RF-RS-70: la página del recibo, con la app instalada, no deja nada guardado", async ({ browser }) => {
  const context = await phoneContext(browser, { serviceWorkers: "allow" });
  const page = await context.newPage();
  await signedIn(page, "/sell", e2ePhoneToken);
  await page.evaluate(async () => void (await navigator.serviceWorker.ready));
  await page.reload();
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.goto("about:blank");
  await page.goto(`/recibo#${secret}`);
  await expect(page.getByRole("button", { name: "Ver mi recibo" })).toBeVisible();
  expect(page.url()).toMatch(/\/recibo$/);
  await page
    .getByRole("button", { name: "Ver mi recibo" })
    .click()
    .catch(() => undefined);
  await page.waitForTimeout(1500);
  const kept = await page.evaluate(async () => {
    const urls = [];
    for (const name of await caches.keys())
      for (const { url } of await (await caches.open(name)).keys()) urls.push(url);
    return JSON.stringify([
      // Without the build's letters in each file's name, which may spell anything («n5KlLpdf»).
      urls.map((url) => url.replace(/-[\w-]{8}(?=\.\w+$)/, "")),
      { ...localStorage },
      { ...sessionStorage },
      history.state,
      document.referrer,
    ]);
  });
  expect(kept).not.toMatch(/recibo[.-]|\/recibo|pdf|payslips\/page/);
  expect(kept).not.toContain(secret);
  await context.close();
});

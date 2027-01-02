// RNF-29 RF-US-10 RF-US-31 (S11 R-2, A-1): with a bad signal the next page takes seconds to come. Until then the old one shows
// nothing of anybody: not the screen of whoever was in, nor the new person's name over it.
import { expect, test, type Page } from "@playwright/test";
import { e2eNoRolesToken, e2eToken } from "./e2eSession";
import { nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { signedIn } from "./signedIn";

test.slow();

const SLOW_MS = 4000;

// What the page shows, told by the page itself, from when it asks for the next one until that one comes, a moment after
// asking: nothing outside it can look while the next is on its way.
const shownWhileLeaving = async (page: Page): Promise<string[]> => {
  const shown: string[] = [];
  let since = Infinity;
  page.on("console", (message) => {
    const text = message.text();
    if (text.startsWith("shown:") && Date.now() > since + 500) shown.push(text);
  });
  await page.route("**/*", async (route) => {
    if (!route.request().isNavigationRequest()) return route.fallback();
    since = Date.now();
    await new Promise((done) => setTimeout(done, SLOW_MS));
    since = Infinity;
    await route.fallback().catch(() => undefined);
  });
  await page.evaluate(() => void setInterval(() => console.log(`shown:${document.body.innerText}`), 200));
  return shown;
};

test("S11 R-2: si entra otra cuenta sobre la sesión vencida, la ventana sigue hasta que llega la página nueva", async ({
  page,
  browser,
}) => {
  const phone = await phoneWithFingerprint(browser);
  await phone.goto("/");
  await signedIn(page, "/settings", e2eNoRolesToken);
  await page.getByText("Cómo se ve").waitFor();
  const code = nextCode(page);
  await page.context().clearCookies();
  // Whatever asks first meets the closed session: this, or something the page asked by itself.
  await page.evaluate(() =>
    document.querySelector<HTMLElement>('[role="radio"][aria-checked="false"]')?.click(),
  );
  await expect(page.getByRole("dialog", { name: "Se cerró la sesión" })).toBeVisible();
  const shown = await shownWhileLeaving(page);
  await phone.evaluate((text) => (globalThis.e2eCode = text), await code);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await expect(page.getByText("Listo: entraste de nuevo")).toBeVisible({ timeout: 40_000 });
  // «Listo» may be said on the old page: the new one comes SLOW_MS later, and then it has its usual time to draw.
  await expect(page.locator("section").getByText("usuario1@ejemplo.com")).toBeVisible({
    timeout: SLOW_MS + 15_000,
  });
  expect(shown.length).toBeGreaterThan(3);
  expect(shown.filter((text) => !text.includes("Se cerró la sesión"))).toEqual([]);
  expect(shown.filter((text) => /Cómo se ve|@ejemplo\.com/.test(text))).toEqual([]);
  await phone.context().close();
});

test("S11 A-1: si le quitan la cuenta, la pantalla se vacía en el momento, aunque el ingreso tarde", async ({
  page,
}) => {
  await signedIn(page, "/catalog", e2eToken);
  await page.getByText("usuario1@ejemplo.com").waitFor();
  await page.getByText(/\$/).first().waitFor();
  const shown = await shownWhileLeaving(page);
  await page.route("**/api/login/account", (route) =>
    route.fulfill({ status: 401, json: { code: "account_removed", message: "removed" } }),
  );
  await page.evaluate(() => void dispatchEvent(new Event("online")));
  await expect(page.getByText("Entrá con tu celular")).toBeVisible({ timeout: 40_000 });
  expect(shown.length).toBeGreaterThan(3);
  expect(shown.filter((text) => /\$|@ejemplo\.com/.test(text))).toEqual([]);
});

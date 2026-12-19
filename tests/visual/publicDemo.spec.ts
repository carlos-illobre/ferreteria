// RF-US-14 The public demo (the GitHub Pages build, VITE_PUBLIC_DEMO=1): the band on every screen, one tap from
// Ingreso to Vender, and «Empezar de nuevo» back to a clean Ingreso.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { publicDemoPort } from "./publicDemoPort";
import { shot } from "./shot";

test.use({ baseURL: `http://localhost:${publicDemoPort}` });

const band = (page: Page): Locator =>
  page.getByRole("status").filter({ hasText: "Demo con datos inventados" });
const ingreso = (): string => (isPhone() ? "Iniciá sesión" : "Entrá con tu celular");

// The computer's countdown moves every second: its ring and its seconds are masked.
const countdown = (page: Page): Locator[] => {
  const row = page.getByText(/^El código cambia en/).locator("..");
  return [row.locator("svg"), row.locator("b")];
};

// One more unit of the sale's first line: the sale in progress is kept in this tab (sessionStorage).
const oneMore = (page: Page): Promise<void> =>
  page.getByRole("button", { name: "Más", exact: true }).first().click();

for (const mode of ["light", "dark"] as const) {
  test(`RF-US-14: Vender carries the demo's band, ${mode}`, async ({ page }) => {
    await open(page, "/sell", { mode, ready: "Lo que lleva" });
    await expect(band(page)).toBeVisible();
    await shot(page, "public-demo-sell");
  });
}

test("RF-US-14: Ingreso carries the band over the approved screen", async ({ page }) => {
  await open(page, "/", { ready: ingreso() });
  if (!isPhone()) await page.frameLocator("iframe").getByText("Lo que lleva").first().waitFor();
  await expect(band(page)).toBeVisible();
  // The sample phone on the computer's table is the app in a frame: not the demo, no band.
  if (!isPhone())
    await expect(page.frameLocator("iframe").getByText("Demo con datos inventados")).toHaveCount(0);
  await shot(page, "public-demo-login", { mask: isPhone() ? [] : countdown(page) });
});

test("RF-US-14: one tap on «Continuar con Google» enters Vender, without asking for any account", async ({
  page,
}) => {
  await open(page, "/", { ready: ingreso() });
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await page.getByText("Lo que lleva").first().waitFor();
  expect(new URL(page.url()).pathname).toBe("/sell");
  await expect(band(page)).toBeVisible();
});

test("RF-US-14: «Probar la demo» is not shown inside the demo", async ({ page }) => {
  await open(page, "/", { ready: ingreso() });
  if (isPhone()) await page.getByRole("button", { name: "Conocer más" }).click();
  await expect(page.getByRole("link", { name: "Privacidad" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Probar la demo" })).toHaveCount(0);
});

test("RF-US-14: «Empezar de nuevo» forgets what the demo kept and goes back to Ingreso", async ({ page }) => {
  await open(page, "/sell", { ready: "Lo que lleva" });
  // What a visitor leaves behind: the dark mode (kept on the device) and the sale in progress (this tab's).
  await page.getByRole("banner").getByRole("button", { name: "Modo oscuro" }).click();
  await page.locator('html[data-theme="dark"]').waitFor({ state: "attached" });
  await oneMore(page);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("ui-mode"))).toBe("dark");
  await expect.poll(() => page.evaluate(() => sessionStorage.length)).toBeGreaterThan(0);
  await band(page).getByRole("button", { name: "Empezar de nuevo" }).click();
  await page.getByText(ingreso()).first().waitFor();
  expect(new URL(page.url()).pathname).toBe("/");
  expect(await page.evaluate(() => localStorage.getItem("ui-mode"))).toBeNull();
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  await page.locator('html[data-theme="light"]').waitFor({ state: "attached" });
});

// CU-01 Ingreso (/login): the approved look of the screen, its layers and its states.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openLogin = async (page: Page, mode: Mode = "light"): Promise<void> => {
  await open(page, "/login", { mode, ready: isPhone() ? "Iniciá sesión" : "Entrá con tu celular" });
  // The computer's phone on the table is the app's Vender in a frame (still, with animations off).
  if (!isPhone()) await page.frameLocator("iframe").getByText("Lo que lleva").first().waitFor();
};

// The computer's countdown moves every second: its ring and its seconds are masked.
const countdown = (page: Page): Locator[] => {
  const row = page.getByText(/^El código cambia en/).locator("..");
  return [row.locator("svg"), row.locator("b")];
};

// Freezes the page's timers (and animation frames) where they are: the waiting states («Apuntá al
// código», «Código leído», «Leído») last only as long as the mock answer takes.
const freeze = (page: Page): Promise<void> => page.clock.pauseAt(new Date("2026-12-11T10:00:00-03:00"));

// The phone's sheet, already up (it rises on an animation frame, which freeze() would stop).
const scanSheet = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: /^Escanear código QR/ }).click();
  await expect(page.getByRole("dialog", { name: "Apuntá al código" })).toBeInViewport({ ratio: 1 });
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openLogin(page, mode);
    await shot(page, "login-default", { mask: isPhone() ? [] : countdown(page) });
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openLogin(page));

  test("know more (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByRole("button", { name: "Conocer más" }).click();
    await page.getByRole("button", { name: "Volver a entrar" }).waitFor();
    await shot(page, "login-more");
  });

  test("scan the computer's code (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await scanSheet(page);
    await freeze(page);
    await shot(page, "login-scan");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openLogin(page));

  test("code read (computer)", async ({ page }) => {
    test.skip(isPhone());
    await page.getByRole("button", { name: "Código para entrar" }).click();
    await page.getByText("Esperando la huella").waitFor();
    await freeze(page);
    await shot(page, "login-read", { mask: countdown(page) });
  });

  test("code read (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await scanSheet(page);
    await page.getByText("Código leído").waitFor();
    await freeze(page);
    await shot(page, "login-scan-read");
  });
});

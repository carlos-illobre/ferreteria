// CU-01 Ingreso (/, the site's address): the approved look of the screen, its layers and its states.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { fontsIn, open, type Mode } from "./open";
import { shot } from "./shot";

// Freezes the page's timers (and animation frames) where they are: the waiting states («Apuntá al
// código», «Código leído», «Leído») last only as long as the mock answer takes.
const freeze = (page: Page): Promise<void> => page.clock.pauseAt(new Date("2026-12-11T10:00:00-03:00"));

// The computer's phone on the table is the app's Vender in a frame (still, with animations off), shown once it
// has loaded (its opacity), with its own fonts.
const frameDrawn = async (page: Page): Promise<void> => {
  await page.frameLocator("iframe").getByText("Lo que lleva").first().waitFor();
  await expect(page.locator("iframe")).toHaveCSS("opacity", "1");
  const frame = await (await page.locator("iframe").elementHandle())?.contentFrame();
  if (frame) await fontsIn(frame);
};

// What shows once the screen is in.
const loginReady = (): string => (isPhone() ? "Iniciá sesión" : "Entrá con tu celular");

const openLogin = async (page: Page, mode: Mode = "light", path = "/"): Promise<void> => {
  await open(page, path, { mode, ready: loginReady() });
  if (!isPhone()) await frameDrawn(page);
};

// What the screen does right after it draws, on the page's clock: its effects run on animation frames and the
// mocks it opens with answer at once. Less than the countdown's first second.
const DRAW_MS = 500;

// The screen as it opens, with the page's timers and animation frames still from the start: the countdown keeps
// its first second and a toast (3.2 s) stays, however long a loaded machine takes to load the screen and its frame.
// Once both have drawn (the frame's title), the clock moves once, DRAW_MS.
const openStill = async (page: Page, mode: Mode = "light", path = "/"): Promise<void> => {
  await freeze(page);
  await open(page, path, { mode, ready: loginReady() });
  if (!isPhone()) await page.frameLocator("iframe").getByRole("heading", { name: "Vender" }).waitFor();
  await page.clock.runFor(DRAW_MS);
  if (isPhone()) return;
  // The code's drawing is fetched apart: once it is there, one more frame, so the screen follows it.
  await page.getByLabel("Código para entrar").locator('path[d^="M"]').nth(1).waitFor({ state: "attached" });
  await page.clock.runFor(100);
  await frameDrawn(page);
};

// The computer's countdown moves every second: its ring and its seconds are masked.
const countdown = (page: Page): Locator[] => {
  const row = page.getByText(/^El código cambia en/).locator("..");
  return [row.locator("svg"), row.locator("b")];
};

// The phone's sheet, already up (it rises on an animation frame, which freeze() would stop).
const scanSheet = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: /^Escanear código QR/ }).click();
  await expect(page.getByRole("dialog", { name: "Apuntá al código" })).toBeInViewport({ ratio: 1 });
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openStill(page, mode);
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
  // The phone's states play with the clock running; the computer's read stops the countdown at its first second.
  test.beforeEach(({ page }) => (isPhone() ? openLogin(page) : openStill(page)));

  test("code read (computer)", async ({ page }) => {
    test.skip(isPhone());
    await page.getByRole("button", { name: "Código para entrar" }).click();
    await page.getByText("Esperando la huella").waitFor();
    await shot(page, "login-read", { mask: countdown(page) });
  });

  // RF-US-02: the fingerprint, asked at once over which computer wants in; by the app's scanner or any camera's link.
  test("fingerprint for a computer (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openLogin(page, "light", "/#qr=AbCdEfGhIjKlMnOpQrSt-_");
    await page.getByText("Con tu huella entra esta compu:").waitFor();
    await freeze(page);
    await shot(page, "login-scan-fingerprint");
  });

  // RF-US-29: the same scanner reads the code of a computer that asks to confirm a change, and says so.
  test("change to confirm on a computer (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openLogin(page, "light", "/?scan=confirm");
    await scanSheet(page);
    await page.getByText("¿Estás haciendo un cambio en esa compu?").waitFor();
    await shot(page, "login-scan-confirm");
  });

  for (const [query, text, name] of [
    ["scan=cancelled&network=other", "Falta la huella", "elsewhere"],
    ["scan=noSession", "Primero entrá con Google", "no-session"],
    ["scan=noFingerprint", "Primero registrá tu huella", "no-fingerprint"],
  ] as const) {
    test(`computer's code: ${name} (phone)`, async ({ page }) => {
      test.skip(!isPhone());
      await openLogin(page, "light", `/?${query}`);
      await scanSheet(page);
      await page.getByText(text).waitFor();
      await shot(page, `login-scan-${name}`);
    });
  }
});

// CU-01: why the sign-in did not go in, in the app's toast. The previews reach each case by the address: the return
// from Google (?google=) and the mocks' fingerprint (?fingerprint=).
test.describe("sign-in problems", () => {
  const told = async (page: Page, text: string, name: string): Promise<void> => {
    await page.getByText(text).waitFor();
    await freeze(page);
    await shot(page, `login-${name}`, { mask: isPhone() ? [] : countdown(page) });
  };

  for (const [google, text] of [
    ["failed", "No se pudo entrar con Google. Probá de nuevo."],
    ["limited", "Demasiados intentos. Esperá unos minutos y probá de nuevo."],
  ] as const) {
    // Back from Google the toast shows as the screen opens.
    test(`Google ${google}`, async ({ page }) => {
      await openStill(page, "light", `/?google=${google}`);
      await page.getByText(text).waitFor();
      await shot(page, `login-google-${google}`, { mask: isPhone() ? [] : countdown(page) });
    });
  }

  for (const [fingerprint, text] of [
    ["failed", "No se pudo entrar con la huella. Probá de nuevo."],
    ["offline", "Sin conexión. Probá de nuevo cuando vuelva."],
  ] as const) {
    test(`fingerprint ${fingerprint} (phone)`, async ({ page }) => {
      test.skip(!isPhone());
      await openLogin(page, "light", `/?fingerprint=${fingerprint}`);
      await page.getByRole("button", { name: /^Ingresar con huella/ }).click();
      await told(page, text, `fingerprint-${fingerprint}`);
    });
  }

  test("fingerprint not registered (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openLogin(page, "light", "/?google=in&fingerprint=failed");
    await page.getByRole("button", { name: "Registrar la huella" }).click();
    await told(page, "No se pudo registrar la huella. Probá de nuevo.", "fingerprint-not-registered");
  });
});

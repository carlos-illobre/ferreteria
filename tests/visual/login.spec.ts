// CU-01 Ingreso (/, the site's address): the approved look of the screen, its layers and its states.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openLogin = async (page: Page, mode: Mode = "light", path = "/"): Promise<void> => {
  await open(page, path, { mode, ready: isPhone() ? "Iniciá sesión" : "Entrá con tu celular" });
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

  // RF-US-02: which computer asked for the code read, before the fingerprint.
  test("computer to check (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await scanSheet(page);
    await page.getByText("¿Sos vos en esa compu?").waitFor();
    await shot(page, "login-scan-check");
  });

  test("computer on another network (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openLogin(page, "light", "/?network=other");
    await scanSheet(page);
    await page.getByText("Otra, no la del celular").waitFor();
    await shot(page, "login-scan-elsewhere");
  });

  test("code read (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await scanSheet(page);
    await page.getByRole("button", { name: "Sí, soy yo" }).click();
    await page.getByText("Código leído").waitFor();
    await freeze(page);
    await shot(page, "login-scan-read");
  });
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
    test(`Google ${google}`, async ({ page }) => {
      await openLogin(page, "light", `/?google=${google}`);
      await told(page, text, `google-${google}`);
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

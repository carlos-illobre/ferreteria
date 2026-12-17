// RF-US-06 (CU-06 «Escaneo desde el celular», ADR-0030 §2): on the computer, Productos asks the user's phone to scan;
// the phone's camera opens over the screen it has open, reads the code, and the product arrives on the computer.
// The phone's camera "reads" e2eCode.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";

declare global {
  // The code the phone's camera has in front of it.
  var e2eCode: string | undefined;
}

// A Fixnova product: the ERPA list other tests import (lists.spec.ts) leaves it as the invented data has it.
const cement = { code: "7798234563857", name: "Cemento de contacto Fixnova 250 cc" };

// The same user's phone, signed in and unlocked for the day, on Vender.
const phoneOnSell = async (browser: Browser): Promise<Page> => {
  const { baseURL } = test.info().project.use;
  const context = await browser.newContext({
    baseURL: String(baseURL),
    serviceWorkers: "block",
    viewport: { width: 390, height: 844 },
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
  });
  await context.addInitScript(() => {
    (globalThis as unknown as { BarcodeDetector: unknown }).BarcodeDetector = class {
      async detect(): Promise<{ rawValue: string }[]> {
        return globalThis.e2eCode ? [{ rawValue: globalThis.e2eCode }] : [];
      }
    };
  });
  const phone = await context.newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  return phone;
};

// Productos on the computer, its Escanear window waiting for the phone.
const askPhone = async (page: Page): Promise<void> => {
  await signedIn(page, "/catalog");
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const window = page.getByRole("dialog", { name: "Escanear" });
  await window.getByRole("button", { name: /Escanear con el celular/ }).click();
  await expect(window.getByText("Escaneá con el celular")).toBeVisible();
};

test("RF-US-06: escanear con el celular desde Productos", async ({ page, browser }) => {
  const phone = await phoneOnSell(browser);
  await askPhone(page);
  const sheet = phone.getByRole("dialog", { name: "Escanear" });
  await expect(sheet).toBeVisible();
  await phone.evaluate((code) => (globalThis.e2eCode = code), cement.code);
  await expect(phone.getByText("Listo: el código llegó a la computadora")).toBeVisible();
  await expect(sheet).toBeHidden();
  await expect(page.getByText(`Se escaneó «${cement.name}»`)).toBeVisible();
  await phone.context().close();
});

test("RF-US-06: si la compu cancela, la cámara del celular se cierra", async ({ page, browser }) => {
  const phone = await phoneOnSell(browser);
  await askPhone(page);
  const sheet = phone.getByRole("dialog", { name: "Escanear" });
  await expect(sheet).toBeVisible();
  await page.getByRole("dialog", { name: "Escanear" }).getByRole("button", { name: "Cancelar" }).click();
  await expect(sheet).toBeHidden();
  await phone.context().close();
});

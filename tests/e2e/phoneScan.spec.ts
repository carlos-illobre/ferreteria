// RF-US-06 (CU-06 «Escaneo desde el celular», ADR-0030 §2): on the computer, Productos asks the user's phone to scan;
// the phone's camera opens over the screen it has open, reads the code, and the product arrives on the computer.
// The phone's camera "reads" e2eCode.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

// A Fixnova product: the ERPA list other tests import (lists.spec.ts) leaves it as the invented data has it.
const cement = { code: "7798234563857", name: "Cemento de contacto Fixnova 250 cc" };

// The same user's phone, signed in and unlocked for the day, on Vender.
const phoneOnSell = async (browser: Browser): Promise<Page> => {
  const context = await phoneContext(browser);
  const phone = await context.newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  return phone;
};

// Productos on the computer, its Escanear window waiting for the phone. A code that arrives before the computer's
// first download ends waits for it (scanBeforeCatalog.spec.ts). The scan is asked once the list is in: asked during
// that download, the computer sometimes never learns the phone is connected (no «Escanear con el celular»), a fault
// of the presence channel apart from the scan's.
const askPhone = async (page: Page): Promise<void> => {
  await signedIn(page, "/catalog");
  await page.getByText(cement.name).first().waitFor();
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const window = page.getByRole("dialog", { name: "Escanear" });
  await window.getByRole("button", { name: /Escanear con el celular/ }).click();
  await expect(window.getByText("Escaneá con el celular")).toBeVisible();
};

test("RF-US-04 RF-US-06: escanear con el celular desde Productos", async ({ page, browser }) => {
  const phone = await phoneOnSell(browser);
  await askPhone(page);
  const sheet = phone.getByRole("dialog", { name: "Escanear" });
  await expect(sheet).toBeVisible();
  await phone.evaluate((code) => (globalThis.e2eCode = code), cement.code);
  // The code goes from the phone's camera to the server and on to the computer, which opens the product: on a busy
  // machine that took over expect's 5 s, so each step is awaited within the test's own time. All at once: each notice
  // lasts 3.2 s, and one checked after the other could be gone before its turn.
  await Promise.all([
    phone.getByText("Listo: el código llegó a la computadora").waitFor(),
    sheet.waitFor({ state: "hidden" }),
    page.getByText(`Se escaneó «${cement.name}»`).waitFor(),
  ]);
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

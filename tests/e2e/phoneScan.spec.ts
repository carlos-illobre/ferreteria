// RF-US-06 (CU-06 «Escaneo desde el celular», ADR-0030 §2): on the computer, Productos asks the user's phone to scan;
// the phone's camera opens over the screen it has open, reads the code, and the product arrives on the computer.
// The phone's camera "reads" e2eCode.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { nextCode, phoneWithFingerprint } from "./phoneFingerprint";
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
// first download ends waits for it (scanBeforeCatalog.spec.ts). It is asked during that download, right after the
// screen opens: the phone's presence came when the channel opened, maybe before the computer listened (ADR-0030 §3).
const askPhone = async (page: Page): Promise<void> => {
  await signedIn(page, "/catalog");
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

test("RF-US-06 RF-GE-02 (S11 S-3): si la respuesta se pierde, «Reintentar» en el celular no suma el producto otra vez en la compu", async ({
  page,
  browser,
}) => {
  test.slow();
  const phone = await phoneOnSell(browser);
  await signedIn(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").waitFor();
  const askNext = async (): Promise<void> => {
    await page
      .getByRole("button", { name: /^Escanear/ })
      .first()
      .click();
    const window = page.getByRole("dialog", { name: "Escanear" });
    await window.getByRole("button", { name: /Escanear con el celular/ }).click();
    await expect(phone.getByRole("dialog", { name: "Escanear" })).toBeVisible();
  };
  // The code reaches the computer, but its answer never reaches the phone.
  await phone.route("**/api/catalog/scan", async (route) => {
    await route.fetch();
    await route.abort("connectionreset");
  });
  await askNext();
  await phone.evaluate((code) => (globalThis.e2eCode = code), cement.code);
  const lost = phone.getByRole("alert").filter({ hasText: "la computadora" });
  await expect(lost).toBeVisible({ timeout: 15_000 });
  const line = page.getByText(cement.name);
  await expect(line.first()).toBeVisible({ timeout: 15_000 });
  await phone.evaluate(() => (globalThis.e2eCode = ""));
  await phone.unroute("**/api/catalog/scan");
  // The computer already waits for the next product.
  await askNext();
  await phone.getByRole("dialog", { name: "Escanear" }).getByRole("button", { name: "Cancelar" }).click();
  await lost.getByRole("button", { name: "Reintentar" }).click();
  await expect(phone.getByText("Listo: el código llegó a la computadora")).toBeVisible();
  await page.waitForTimeout(1500);
  // Nothing arrived: the computer still waits for the next one.
  await expect(page.getByRole("dialog", { name: "Escanear" })).toBeVisible();
  await phone.context().close();
});

test("RF-US-06 RF-US-02: sin celular conectado, «Escanear» lo conecta en el momento con el QR y sigue con él", async ({
  page,
  browser,
}) => {
  const phone = await phoneWithFingerprint(browser);
  // Ferrebress is closed on the phone.
  await phone.goto("about:blank");
  await signedIn(page, "/catalog");
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const window = page.getByRole("dialog", { name: "Escanear" });
  const code = nextCode(page, "/api/login/connect/code");
  await window.getByRole("button", { name: "Conectar el celular" }).click();
  await expect(window.getByText("No hay ningún celular conectado")).toBeVisible();
  await expect(window.getByRole("img", { name: "Código para conectar el celular" })).toBeVisible();
  // The computer goes on with the session it had, and the phone never says that a computer came in.
  const traded: string[] = [];
  page.on(
    "request",
    (request) => request.url().endsWith("/api/login/qr/enter") && traded.push(request.url()),
  );
  await phone.goto(await code);
  await expect(phone.getByText("Listo: entraste en este celular")).toBeVisible();
  await expect(window.getByText("Escaneá con el celular")).toBeVisible({ timeout: 15_000 });
  await expect(phone.getByRole("dialog", { name: "Escanear" })).toBeVisible();
  await phone.evaluate((read) => (globalThis.e2eCode = read), cement.code);
  await expect(page.getByText(`Se escaneó «${cement.name}»`)).toBeVisible({ timeout: 15_000 });
  expect(traded).toEqual([]);
  await phone.context().close();
});

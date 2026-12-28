// RF-US-02, RF-US-10 (CU-01 «entrar en la laptop», «sesión vencida»): the computer shows its one-time code, the
// phone reads it with the app's camera and puts the fingerprint, and the computer goes in (with any other camera:
// computerLink.spec.ts); when the computer's session expires
// in the middle of a task, the same code is asked over the screen and the request that failed goes again; a phone with
// no fingerprint registers it on the way (RF-US-09). The phone has Chromium's WebAuthn with a made-up
// authenticator; its camera "reads" the code the computer asked the server for.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2eBarePhoneToken, e2eNow } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { addFingerprintReader, nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { signedIn, signedInAtRest } from "./signedIn";

// A phone signed in with Google today, with no fingerprint registered yet; its camera reads e2eCode.
const phoneWithoutFingerprint = async (browser: Browser, path: string, token: string): Promise<Page> => {
  const context = await phoneContext(browser);
  const phone = await context.newPage();
  await addFingerprintReader(phone);
  await signedIn(phone, path, token);
  return phone;
};

// The same phone, with its fingerprint registered, on Ingreso.
const signedInPhone = async (browser: Browser): Promise<Page> => {
  const phone = await phoneWithFingerprint(browser);
  await phone.goto("/");
  return phone;
};

// The phone reads the code with the app's own camera: the fingerprint is asked at once, and the computer is in.
const scan = async (phone: Page, link: string): Promise<void> => {
  await phone.evaluate((read) => (globalThis.e2eCode = read), link);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await expect(phone.getByText("Listo: la compu ya entró")).toBeVisible();
};

test("RF-US-02: entrar en la compu con el QR y la huella del celular", async ({ page, browser }) => {
  const phone = await signedInPhone(browser);
  await page.clock.setFixedTime(new Date(e2eNow));
  const code = nextCode(page);
  await page.goto("/");
  await expect(page.getByRole("img", { name: "Código para entrar" })).toBeVisible();
  await scan(phone, await code);
  await expect(page).toHaveURL(/\/sell$/);
  await expect(page.getByText("Listo: entraste con la huella del celular")).toBeVisible();
  await expect(phone).toHaveURL(/\/sell$/);
  await phone.context().close();
});

test("RF-US-10: la sesión vencida pide entrar encima y repite lo que falló", async ({ page, browser }) => {
  const phone = await signedInPhone(browser);
  await signedInAtRest(page, "/settings");
  await page.getByText("Cómo se ve").waitFor();
  await page.context().clearCookies();
  const code = nextCode(page);
  const saved = page.waitForResponse(
    (response) => response.url().endsWith("/api/settings/preferences") && response.ok(),
  );
  await page.getByRole("radio", { name: /Acero/ }).click();
  await expect(page.getByRole("dialog", { name: "Se cerró la sesión" })).toBeVisible();
  await scan(phone, await code);
  await expect(page.getByText("Listo: entraste de nuevo")).toBeVisible();
  expect((await saved).request().postData()).toContain("palette");
  await page.reload();
  await expect(page.getByRole("radio", { name: /Acero/ })).toBeChecked();
  await phone.context().close();
});

test("RF-US-02, RF-US-09: un celular sin huella la registra en el momento y la compu entra", async ({
  page,
  browser,
}) => {
  const phone = await phoneWithoutFingerprint(browser, "/", e2eBarePhoneToken);
  await page.clock.setFixedTime(new Date(e2eNow));
  const next = nextCode(page);
  await page.goto("/");
  await phone.goto(await next);
  await expect(phone.getByText("Primero registrá tu huella")).toBeVisible();
  await phone.getByRole("button", { name: "Registrar la huella" }).click();
  await expect(phone.getByText("Listo: la compu ya entró")).toBeVisible();
  await expect(page).toHaveURL(/\/sell$/);
  await expect(phone).toHaveURL(/\/sell$/);
  await phone.context().close();
});

// RF-US-02, RF-US-10 (CU-01 «entrar en la laptop», «sesión vencida»): the computer shows its one-time code, the
// signed-in phone reads it, shows which computer asked for it, its owner says it is theirs and puts the fingerprint,
// and the computer goes in; when the computer's session expires
// in the middle of a task, the same code is asked over the screen and the request that failed goes again; a phone with
// no fingerprint registers it from the notice (RF-US-09). The phone has Chromium's WebAuthn with a made-up
// authenticator; its camera "reads" the code the computer asked the server for.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2eBarePhoneToken, e2eNow, e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

// The computer's next code, as the server gives it to the screen.
const nextCode = (page: Page): Promise<string> =>
  page
    .waitForResponse((response) => response.url().endsWith("/api/login/qr/new"))
    .then(async (response) => ((await response.json()) as { code: string }).code);

// A phone signed in with Google today, with no fingerprint registered yet; its camera reads e2eCode.
const phoneWithoutFingerprint = async (
  browser: Browser,
  path: string,
  token = e2ePhoneToken,
): Promise<Page> => {
  const context = await phoneContext(browser);
  const phone = await context.newPage();
  const cdp = await context.newCDPSession(phone);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  await signedIn(phone, path, token);
  return phone;
};

// The same phone, with its fingerprint registered, on Ingreso.
const signedInPhone = async (browser: Browser): Promise<Page> => {
  const phone = await phoneWithoutFingerprint(browser, "/?google=in");
  await phone
    .getByRole("dialog", { name: "Registrá tu huella" })
    .getByRole("button", { name: "Registrar la huella" })
    .click();
  await expect(phone).toHaveURL(/\/sell$/);
  await phone.goto("/");
  return phone;
};

// The phone reads the code with its camera, its owner checks the computer that asked for it (this test's browser,
// on the phone's network) and puts the fingerprint.
const scan = async (phone: Page, code: string): Promise<void> => {
  await phone.evaluate((read) => (globalThis.e2eCode = read), code);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  const check = phone.getByRole("dialog", { name: "Confirmá la compu" });
  await expect(check.getByText("¿Sos vos en esa compu?")).toBeVisible();
  await expect(check.getByText("Chrome", { exact: true })).toBeVisible();
  await expect(check.getByText("La del celular")).toBeVisible();
  await check.getByRole("button", { name: "Sí, soy yo" }).click();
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
  await phone.context().close();
});

test("RF-US-02: si no es su compu, «No, cancelar» la deja afuera", async ({ page, browser }) => {
  const phone = await signedInPhone(browser);
  await page.clock.setFixedTime(new Date(e2eNow));
  const code = nextCode(page);
  await page.goto("/");
  await phone.evaluate((read) => (globalThis.e2eCode = read), await code);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await phone.getByRole("button", { name: "No, cancelar" }).click();
  await expect(phone.getByRole("dialog", { name: "Confirmá la compu" })).toBeHidden();
  await expect(page.getByText("Esperando la huella")).toBeVisible();
  await expect(page).not.toHaveURL(/\/sell$/);
  await phone.context().close();
});

test("RF-US-10: la sesión vencida pide entrar encima y repite lo que falló", async ({ page, browser }) => {
  const phone = await signedInPhone(browser);
  await signedIn(page, "/settings");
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

test("RF-US-02, RF-US-09: un celular sin huella la registra desde el aviso y escanea de nuevo", async ({
  page,
  browser,
}) => {
  const phone = await phoneWithoutFingerprint(browser, "/", e2eBarePhoneToken);
  await page.clock.setFixedTime(new Date(e2eNow));
  let code = nextCode(page);
  await page.goto("/");
  await phone.evaluate((read) => (globalThis.e2eCode = read), await code);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await phone.getByRole("button", { name: "Sí, soy yo" }).click();
  await expect(phone.getByText("primero registrá tu huella en este celular")).toBeVisible();
  await phone.getByRole("button", { name: "Registrar huella" }).click();
  await expect(
    phone.getByText("Listo: tu huella quedó registrada. Escaneá el código de nuevo."),
  ).toBeVisible();
  code = nextCode(page);
  await page.reload();
  await scan(phone, await code);
  await expect(page).toHaveURL(/\/sell$/);
  await phone.context().close();
});

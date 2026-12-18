// CU-01 «la primera vez», RF-US-09: on the phone, back from Google, the fingerprint is registered and Vender opens;
// later the fingerprint of the day lets it in. The real WebAuthn of Chromium, with a made-up phone's authenticator.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";

test.use({ viewport: { width: 390, height: 844 } });

// A phone with a fingerprint reader that always recognizes its owner.
const withFingerprintReader = async (page: Page): Promise<void> => {
  const cdp = await page.context().newCDPSession(page);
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
};

test("RF-US-09: registrar la huella después de Google y entrar con ella", async ({ page }) => {
  await withFingerprintReader(page);
  await signedIn(page, "/?google=in", e2ePhoneToken);
  const sheet = page.getByRole("dialog", { name: "Registrá tu huella" });
  await sheet.getByRole("button", { name: "Registrar la huella" }).click();
  // Exact: the closing sheet still says «Con la huella registrada…».
  await expect(page.getByText("Huella registrada", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/sell$/);

  await page.goto("/settings");
  await expect(page.getByText("Registrada en el celular el 16/12")).toBeVisible();
  await expect(page.getByText("usuario1@ejemplo.com")).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: /^Ingresar con huella/ }).click();
  await expect(page).toHaveURL(/\/sell$/);
});

// What the app does once the session is known has had time to happen.
const settled = (page: Page): Promise<void> =>
  page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve, 300)));

// RF-US-07, CU-01: Ingreso is the site's address. Without a session it shows at once, never another screen first;
// with one, the computer goes on to Vender; back from Google, the phone still offers its fingerprint first.
test.describe("en la compu", () => {
  test.use({ viewport: { width: 1366, height: 768 } });

  test("CU-01: sin sesión, la dirección del sitio es el ingreso, sin mostrar otra pantalla", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      new MutationObserver(() => {
        if (document.body?.textContent?.includes("Todavía no está")) sessionStorage.setItem("flashed", "yes");
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    // A slow answer, as over the phone network: Ingreso is up while the session is still unknown.
    await page.route("**/api/login/account", async (request) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await request.continue();
    });
    const account = page.waitForResponse("**/api/login/account");
    await page.goto("/");
    await expect(page.getByText("Entrá con tu celular")).toBeVisible();
    await account;
    await settled(page);
    expect(new URL(page.url()).pathname).toBe("/");
    // Kept in sessionStorage, in case anything loads the page again on the way.
    expect(await page.evaluate(() => sessionStorage.getItem("flashed"))).toBeNull();
  });

  test("RF-US-07: con sesión, la dirección del sitio lleva a Vender", async ({ page }) => {
    await signedIn(page, "/");
    await expect(page).toHaveURL(/\/sell$/);
    await expect(page.getByRole("heading", { name: "Vender" }).first()).toBeVisible();
    // The address was replaced: «back» does not return to Ingreso.
    await page.goBack();
    expect(page.url()).toBe("about:blank");
  });
});

test("RF-US-02: en el celular con sesión, la dirección del sitio queda en el ingreso para leer el código de la compu", async ({
  page,
}) => {
  const account = page.waitForResponse("**/api/login/account");
  await signedIn(page, "/", e2ePhoneToken);
  expect((await account).ok()).toBe(true);
  await settled(page);
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.getByRole("button", { name: /^Escanear código QR/ })).toBeVisible();
});

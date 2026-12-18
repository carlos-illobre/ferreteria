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
  await signedIn(page, "/login?google=in", e2ePhoneToken);
  const sheet = page.getByRole("dialog", { name: "Registrá tu huella" });
  await sheet.getByRole("button", { name: "Registrar la huella" }).click();
  // Exact: the closing sheet still says «Con la huella registrada…».
  await expect(page.getByText("Huella registrada", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/sell$/);

  await page.goto("/settings");
  await expect(page.getByText("Registrada en el celular el 16/12")).toBeVisible();
  await expect(page.getByText("usuario1@ejemplo.com")).toBeVisible();

  await page.goto("/login");
  await page.getByRole("button", { name: /^Ingresar con huella/ }).click();
  await expect(page).toHaveURL(/\/sell$/);
});

// RF-US-07, CU-01: the site's address goes to Ingreso without a session and to Vender with one; no screen flashes.
test("RF-US-07: la dirección del sitio lleva al ingreso sin sesión, sin mostrar otra pantalla", async ({
  page,
}) => {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.body?.textContent?.includes("Todavía no está")) sessionStorage.setItem("flashed", "yes");
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  // A slow answer, as over the phone network: the address must stay blank while the session is unknown.
  await page.route("**/api/login/account", async (request) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await request.continue();
  });
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Iniciá sesión" })).toBeVisible();
  // Ingreso is a new page load: what the address showed before is kept in sessionStorage.
  expect(await page.evaluate(() => sessionStorage.getItem("flashed"))).toBeNull();
});

test("RF-US-07: con sesión, la dirección del sitio lleva a Vender", async ({ page }) => {
  await signedIn(page, "/");
  await expect(page).toHaveURL(/\/sell$/);
  await expect(page.getByRole("heading", { name: "Vender" }).first()).toBeVisible();
});

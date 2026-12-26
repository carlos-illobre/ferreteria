// End-to-end tests (ADR-0046): the phone's fingerprint reader, Chromium's WebAuthn with a made-up authenticator that
// always recognizes its owner (RF-US-09); the phone with it registered; and the computer's code it reads (RF-US-02).
import { expect, type Browser, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { phoneContext, type PhoneOptions } from "./phoneContext";
import { signedIn } from "./signedIn";

export const addFingerprintReader = async (page: Page): Promise<void> => {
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

// Back from Google, the phone registers its fingerprint and goes in.
export const registerOnPhone = async (page: Page, token = e2ePhoneToken): Promise<void> => {
  await signedIn(page, "/?google=in", token);
  await page
    .getByRole("dialog", { name: "Registrá tu huella" })
    .getByRole("button", { name: "Registrar la huella" })
    .click();
  await expect(page).toHaveURL(/\/sell$/);
};

// A phone of its own, with that session and its fingerprint registered.
export const phoneWithFingerprint = async (
  browser: Browser,
  { token = e2ePhoneToken, ...options }: PhoneOptions & { token?: string } = {},
): Promise<Page> => {
  const phone = await (await phoneContext(browser, options)).newPage();
  await addFingerprintReader(phone);
  await registerOnPhone(phone, token);
  return phone;
};

// The link in the computer's next QR, from the code the server gives the screen: to come in, or to confirm who acts
// (RF-US-29). Any camera opens it; the app's own reads it.
export const nextCode = (page: Page, path = "/api/login/qr/new"): Promise<string> =>
  page
    .waitForResponse((response) => response.url().endsWith(path))
    .then(async (response) => {
      expect(response.status()).toBe(200);
      const { code } = (await response.json()) as { code: string };
      return `${new URL(response.url()).origin}/#qr=${code}`;
    });

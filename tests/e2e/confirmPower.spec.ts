// RF-US-29 (ADR-0047 §8): a change of power asks to confirm who makes it. On the phone, taking away the access of an
// account with Administrador opens «Confirmá que sos vos» over Administración; cancelled, nothing changes; with the
// fingerprint, the same change goes again by itself. The real WebAuthn of Chromium, with a made-up authenticator.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";

test.use({ viewport: { width: 390, height: 844 } });

const TARGET = "usuario4@ejemplo.com";

// A phone with a fingerprint reader that always recognizes its owner, registered back from Google.
const phoneWithFingerprint = async (page: Page): Promise<void> => {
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
  await signedIn(page, "/?google=in", e2ePhoneToken);
  await page.getByRole("button", { name: "Registrar la huella" }).click();
  await expect(page.getByText("Huella registrada", { exact: true })).toBeVisible();
};

const removeTarget = async (page: Page): Promise<void> => {
  await page.goto("/admin");
  const row = page
    .locator("div")
    .filter({ hasText: TARGET })
    .filter({ has: page.getByRole("button", { name: "Quitar el acceso" }) })
    .last();
  await row.getByRole("button", { name: "Quitar el acceso" }).click();
};

test("RF-US-29: quitar el acceso de alguien con Administrador pide la huella; cancelado no cambia nada, con la huella se hace", async ({
  page,
}) => {
  await phoneWithFingerprint(page);
  const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });

  await removeTarget(page);
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByText("No se hizo el cambio")).toBeVisible();
  await page.reload();
  await expect(page.getByText(TARGET)).toBeVisible();

  await removeTarget(page);
  const removed = page.waitForResponse((r) => r.url().endsWith("/api/admin/removeUser") && r.ok());
  await gate.getByRole("button", { name: "Confirmar con la huella" }).click();
  await removed;
  await expect(gate).toBeHidden();
  await page.reload();
  await expect(page.getByText("Quién puede entrar")).toBeVisible();
  await expect(page.getByText(TARGET)).toHaveCount(0);
});

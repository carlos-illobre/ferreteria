// RF-US-29 (ADR-0047 §8): a change of power asks to confirm who makes it. On the phone, taking away the access of an
// account with Administrador, or giving Administrador to someone, opens «Confirmá que sos vos» over Administración;
// cancelled, only «No se hizo el cambio» shows and the screen goes back to how it was; with the fingerprint, the same
// change goes again by itself, and for 5 minutes the next one does not ask. On the computer it asks for Google
// again. Each «Cancelar» goes to the audit (RF-AU-10) while the layer closes at once. The real WebAuthn of Chromium,
// with a made-up authenticator.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";

test.use({ viewport: { width: 390, height: 844 } });

const REMOVED = "usuario4@ejemplo.com";
const GIVEN = "usuario5@ejemplo.com";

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

// The row of an account: the innermost block with its email and the button.
const rowOf = (page: Page, email: string, button: string): Locator =>
  page
    .locator("div")
    .filter({ hasText: email })
    .filter({ has: page.getByRole("button", { name: button }) })
    .last();

const removeAccount = async (page: Page): Promise<void> => {
  await rowOf(page, REMOVED, "Quitar el acceso").getByRole("button", { name: "Quitar el acceso" }).click();
};

const giveAdmin = async (page: Page): Promise<void> => {
  await rowOf(page, GIVEN, "Cambiar los roles").getByRole("button", { name: "Cambiar los roles" }).click();
  const sheet = page.getByRole("dialog", { name: "Roles de la persona" });
  await sheet.getByRole("checkbox", { name: /^\s*Administrador/ }).click();
  await sheet.getByRole("button", { name: "Guardar", exact: true }).click();
};

// Cancelled: the one notice is «No se hizo el cambio», and the server heard it.
const cancel = async (page: Page, gate: Locator): Promise<void> => {
  const heard = page.waitForResponse((r) => r.url().endsWith("/api/login/confirm/cancelled"));
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(gate).toBeHidden();
  const notices = page.locator('[role="status"], [role="alert"]').filter({ visible: true });
  await expect(notices).toHaveText(["No se hizo el cambio"]);
  expect([(await heard).status(), await (await heard).json()]).toEqual([200, { isCancelled: true }]);
};

test.describe("en la compu", () => {
  test.use({ viewport: { width: 1366, height: 768 } });

  test("RF-US-29 RF-AU-10: dar Administrador pide Google otra vez; «Cancelar» no cambia nada y queda en la auditoría", async ({
    page,
  }) => {
    await signedIn(page, "/admin");
    const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });
    await giveAdmin(page);
    await expect(gate.getByText(/Entrá otra vez con tu cuenta de Google/)).toBeVisible();
    await cancel(page, gate);
    await expect(rowOf(page, GIVEN, "Cambiar los roles")).not.toContainText("Administrador");
  });
});

test("RF-US-29 RF-AU-10: quitar el acceso de alguien con Administrador y dar Administrador piden la huella; cancelado no cambia nada", async ({
  page,
}) => {
  await phoneWithFingerprint(page);
  const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });
  await page.goto("/admin");

  await removeAccount(page);
  await cancel(page, gate);
  await expect(page.getByText(REMOVED)).toBeVisible();

  await giveAdmin(page);
  await cancel(page, gate);
  await expect(rowOf(page, GIVEN, "Cambiar los roles")).not.toContainText("Administrador");

  await giveAdmin(page);
  const given = page.waitForResponse((r) => r.url().endsWith("/api/admin/giveRole") && r.ok());
  await gate.getByRole("button", { name: "Confirmar con la huella" }).click();
  await given;
  await expect(gate).toBeHidden();
  await page.reload();
  await expect(rowOf(page, GIVEN, "Cambiar los roles")).toContainText("Administrador");

  // Confirmed a moment ago: taking away the access goes at once.
  const removed = page.waitForResponse((r) => r.url().endsWith("/api/admin/removeUser") && r.ok());
  await removeAccount(page);
  await removed;
  await expect(gate).toBeHidden();
  await page.reload();
  await expect(page.getByText("Quién puede entrar")).toBeVisible();
  await expect(page.getByText(REMOVED)).toHaveCount(0);
});

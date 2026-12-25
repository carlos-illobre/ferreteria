// RF-US-29 (ADR-0047 §8): on the computer, a change of power is confirmed with the fingerprint on the phone. The real
// server and Chromium's WebAuthn, with two devices: the computer shows its code and stays where it was, with what was
// typed; the phone reads it from «Más», says what it approves and puts the fingerprint, and the change goes through.
// Also what must not confirm: «No, cancelar», a phone with another account, a code to come in, and a stolen session of
// the phone more than 10 minutes after Google (RF-US-33). The account is as the only one of a new installation: it never
// used a phone, so the computer says how to begin. The tests go in order: the fingerprint is registered in the second.
import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  e2eBarePhoneToken,
  e2eOwnerEmail,
  e2eOwnerOldPhoneToken,
  e2eOwnerPhoneToken,
  e2eOwnerToken,
} from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { addFingerprintReader, nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { signedIn } from "./signedIn";

const CONFIRM = "/api/login/confirm/code";
const GIVEN = "usuario2@ejemplo.com";

const gateOf = (page: Page): Locator => page.getByRole("dialog", { name: "Confirmá que sos vos" });

const rowOf = (page: Page): Locator =>
  page
    .locator("div")
    .filter({ hasText: GIVEN })
    .filter({ has: page.getByRole("button", { name: "Cambiar los roles" }) })
    .last();

// Ticks or unticks SuperAdministrador for that account and saves.
const tickSuperAdmin = async (page: Page): Promise<void> => {
  await rowOf(page).getByRole("button", { name: "Cambiar los roles" }).click();
  const sheet = page.getByRole("dialog", { name: "Roles de la persona" });
  await sheet.getByRole("checkbox", { name: /^\s*SuperAdministrador/ }).click();
  await sheet.getByRole("button", { name: "Guardar", exact: true }).click();
};

// The same, and the code the computer then shows.
const changeSuperAdmin = async (page: Page): Promise<string> => {
  const code = nextCode(page, CONFIRM);
  await tickSuperAdmin(page);
  await expect(gateOf(page).getByRole("img", { name: "Código para confirmar" })).toBeVisible();
  return code;
};

const anotherCode = (page: Page): Promise<string> => {
  const code = nextCode(page, CONFIRM);
  return gateOf(page)
    .getByRole("button", { name: "Pedir otro código" })
    .click()
    .then(() => code);
};

// The phone, already in, reads the code from «Más».
const readFromMore = async (phone: Page, code: string): Promise<void> => {
  await phone.evaluate((read) => (globalThis.e2eCode = read), code);
  await phone.getByRole("button", { name: "Más" }).last().click();
  await phone.getByRole("menuitem", { name: /^Escanear código QR/ }).click();
};

const question = (phone: Page): Locator =>
  phone
    .getByRole("dialog", { name: "Confirmá el cambio" })
    .getByText("¿Estás haciendo un cambio en esa compu?");

test.describe.configure({ mode: "serial" });

test("RF-US-29 RF-US-33: sin huella todavía, la compu dice cómo empezar; una sesión robada del celular no registra ninguna ni confirma", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/admin", e2eOwnerToken);
  const code = await changeSuperAdmin(page);
  await expect(gateOf(page).getByText(`Entrá con Google, con ${e2eOwnerEmail}`)).toBeVisible();
  await expect(gateOf(page).getByText(/Registrá la huella \(se puede hasta 10 minutos/)).toBeVisible();

  const thief = await (await phoneContext(browser)).newPage();
  await addFingerprintReader(thief);
  await signedIn(thief, "/?google=in", e2eOwnerOldPhoneToken);
  await thief.getByRole("button", { name: "Registrar la huella" }).click();
  const again = thief.getByText("Para registrar tu huella, entrá de nuevo con Google en este celular.");
  await expect(again.first()).toBeVisible();
  await thief.goto("/sell");
  await readFromMore(thief, code);
  await expect(question(thief)).toBeVisible();
  await thief.getByRole("button", { name: "Sí, lo pedí yo" }).click();
  await expect(thief.getByText("Primero registrá tu huella")).toBeVisible();
  await thief.getByRole("button", { name: "Registrar la huella" }).click();
  await expect(thief.getByText("Primero entrá con Google")).toBeVisible();
  await expect(gateOf(page)).toBeVisible();
  await gateOf(page).getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByText("No se hizo el cambio")).toBeVisible();
  await expect(rowOf(page)).not.toContainText("SuperAdministrador");
  await thief.context().close();
});

test("RF-US-29: la compu confirma con la huella del celular y el cambio se guarda solo; por unos minutos no vuelve a pedir", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/admin", e2eOwnerToken);
  // A phone with another account is told so, and so is the computer.
  const others = await (await phoneContext(browser)).newPage();
  await signedIn(others, "/sell", e2eBarePhoneToken);
  await readFromMore(others, await changeSuperAdmin(page));
  await expect(others.getByText("Esa compu está con otra cuenta.")).toBeVisible();
  await expect(gateOf(page).getByText("Ese celular tiene otra cuenta")).toBeVisible();
  await others.context().close();

  // The owner's phone: first «No, cancelar», then the fingerprint.
  const phone = await phoneWithFingerprint(browser, e2eOwnerPhoneToken);
  await readFromMore(phone, await anotherCode(page));
  await expect(question(phone)).toBeVisible();
  await expect(gateOf(page).getByText("Esperando la huella")).toBeVisible();
  await phone.getByRole("button", { name: "No, cancelar" }).click();
  await expect(gateOf(page).getByText("En el celular pusiste que no")).toBeVisible();
  await expect(phone.getByRole("dialog")).toHaveCount(0);
  // The link of any camera asks the same: it never skips the question (RF-US-29).
  await phone.goto(await anotherCode(page));
  await expect(question(phone)).toBeVisible();
  const given = page.waitForResponse((r) => r.url().endsWith("/api/admin/giveRole") && r.ok());
  await phone.getByRole("button", { name: "Sí, lo pedí yo" }).click();
  await expect(phone.getByText("Listo: confirmaste. El cambio sigue en la compu.")).toBeVisible();
  await given;
  await expect(gateOf(page)).toBeHidden();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(rowOf(page)).toContainText("SuperAdministrador");

  // Confirmed a moment ago: taking it back goes at once.
  const taken = page.waitForResponse((r) => r.url().endsWith("/api/admin/takeRole") && r.ok());
  await tickSuperAdmin(page);
  await taken;
  await expect(gateOf(page)).toBeHidden();
  await expect(rowOf(page)).not.toContainText("SuperAdministrador");
  await phone.context().close();
});

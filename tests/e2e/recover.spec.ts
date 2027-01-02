// RF-CF-33 RF-CF-14 CU-20: recovering from the screen against the real backend, which really ends and starts again (recoverServer.mjs): what would
// be lost, the word, its own fingerprint, what every screen says meanwhile and what is there after; then deleting the
// database of before.
import { expect, test } from "@playwright/test";
import { e2eBackToken, e2eConfirmedToken, e2eRecoverPort } from "./e2eSession";
import { phoneWithFingerprint } from "./phoneFingerprint";
import { signedIn } from "./signedIn";

test.use({ baseURL: `http://localhost:${e2eRecoverPort}` });

test("RF-CF-33: se prepara, dice qué se pierde, pide la palabra y la huella, vuelve sola y deja borrar la base de antes", async ({
  browser,
  page,
}) => {
  // The server starts twice.
  test.setTimeout(120_000);
  const waiting = "Se está recuperando una copia";
  const gateName = "Confirmá que sos vos";
  await signedIn(page, "/customers", e2eConfirmedToken);
  await expect(page.getByText("Cliente de prueba de después")).toBeVisible();

  const phone = await phoneWithFingerprint(browser, { baseURL: `http://localhost:${e2eRecoverPort}` });
  await phone.goto("/backups");
  // Its session confirmed a moment ago: preparing does not ask again.
  await phone.getByRole("button", { name: "Volver a la de Jueves, 12:00" }).click();
  await expect(phone.getByText("Volvés a como estaba el sistema: Jueves, 12:00")).toBeVisible();
  await expect(phone.getByText("1 cliente nuevo")).toBeVisible();
  const recover = phone.getByRole("button", { name: "Recuperar esta copia" });
  await expect(recover).toBeDisabled();
  await phone.getByLabel("Escribí RECUPERAR").fill("recuperar");
  // From here on the clock goes on: the screens ask every few seconds whether the server is back.
  for (const one of [phone, page]) await one.clock.resume();
  await recover.click();
  // The last step asks for a fingerprint of its own.
  const gate = phone.getByRole("dialog", { name: gateName });
  await gate.getByRole("button", { name: /huella/i }).click();

  for (const one of [phone, page]) await expect(one.getByRole("heading", { name: waiting })).toBeVisible();
  // Back by itself: everybody has to come in again.
  for (const one of [phone, page]) {
    await expect(one.getByRole("heading", { name: waiting })).toHaveCount(0, { timeout: 60_000 });
    await expect(one.getByText(/Google/).first()).toBeVisible();
  }

  await signedIn(page, "/customers", e2eBackToken);
  await expect(page.getByRole("heading", { name: "Clientes" }).first()).toBeVisible();
  await expect(page.getByText("Cliente de prueba de después")).toHaveCount(0);
  await page.goto("/backups");
  await expect(page.getByText("Se restauró la copia").first()).toBeVisible();
  await page.getByRole("button", { name: "Borrar la de Hoy, 12:00" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Borrar", exact: true }).click();
  await expect(page.getByRole("button", { name: "Borrar la de Hoy, 12:00" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Borrar la de Jueves, 12:00" })).toBeVisible();
});

// RF-US-06 (CU-02, ADR-0030 §3): Configuración, opened when the computer's event channel was already open and the
// phone already connected, shows the linked phone: the presence came when the channel opened, before the screen
// listened.
import { expect, test } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

test("RF-US-06: Configuración muestra el celular que ya estaba conectado", async ({ page, browser }) => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  await signedIn(page, "/catalog");
  // The computer already knows the phone is connected: Escanear offers it.
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const window = page.getByRole("dialog", { name: "Escanear" });
  await expect(window.getByRole("button", { name: /Escanear con el celular/ })).toBeVisible();
  await window.getByRole("button", { name: "Cancelar" }).click();
  await expect(window).toBeHidden();
  await page.getByRole("button", { name: "Más" }).click();
  await page.getByRole("button", { name: "Configuración" }).click();
  await expect(page.getByRole("heading", { name: "Configuración" })).toBeVisible();
  await expect(page.getByText("Celular de Usuario1 · ahora")).toBeVisible();
  await expect(page.getByText("Sin celular conectado")).toBeHidden();
  await phone.context().close();
});

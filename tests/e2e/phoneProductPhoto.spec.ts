// RF-IN-11 RF-US-04 RF-US-06 (ADR-0030 §2): on the computer, a product's photo asked to the user's phone: its camera opens
// over the screen it has open, with the product's name; the photo comes to the computer, where it is confirmed.
import { expect, test } from "@playwright/test";
import { byComputer } from "./byComputer";
import { nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { askPhone, cameraOf, openPhoto, phoneOnSell, sentIn, shoot } from "./phonePhotoSteps";

test("RF-IN-11: la foto que saca el celular llega a la compu, se confirma ahí y queda guardada", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window, name } = await openPhoto(page);
  await expect(window.locator("video")).toHaveCount(0);
  await askPhone(window);
  await expect(window.getByText("Elegir un archivo")).toBeVisible();
  await expect(cameraOf(phone)).toContainText(name);
  await Promise.all([phone.getByText("Listo: la foto llegó a la computadora").waitFor(), shoot(phone)]);
  const sent = sentIn(window);
  await expect(sent).toBeVisible();
  // Another one: the phone's camera opens again.
  await window.getByRole("button", { name: "Sacarla de nuevo" }).click();
  await shoot(phone);
  await expect(sent).toBeVisible();
  // The phone goes away: the photo to check stays.
  await phone.context().close();
  await expect(window.getByRole("button", { name: /Conectar el celular|Usar la computadora/ })).toBeVisible();
  await expect(sent).toBeVisible();
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/catalog/savePhoto"));
  await window.getByRole("button", { name: "Usar esta foto" }).click();
  expect((await saved).status()).toBe(200);
  await expect(page.getByText(`Se guardó la foto de «${name}»`)).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: `Foto de ${name}: tocá para verla grande` }).first(),
  ).toBeVisible();
});

test("RF-IN-11: cancelar en la compu cierra la cámara del celular", async ({ page, browser }) => {
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await askPhone(window);
  await expect(cameraOf(phone)).toBeVisible();
  await window.getByRole("button", { name: "Cancelar" }).click();
  await expect(cameraOf(phone)).toBeHidden();
  await phone.context().close();
});

test("RF-IN-11: si el celular cierra la cámara sin la foto, la compu lo dice y la pide de nuevo, o vuelve a su cámara", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await askPhone(window);
  await cameraOf(phone).getByRole("button", { name: "Cerrar" }).click();
  await expect(window.getByText("En el celular se cerró la cámara sin sacar la foto.")).toBeVisible();
  await window.getByRole("button", { name: "Pedirla de nuevo" }).click();
  await expect(cameraOf(phone)).toBeVisible();
  await window.getByRole("button", { name: "Usar la computadora" }).click();
  await expect(cameraOf(phone)).toBeHidden();
  await expect(window.locator("video")).toBeVisible();
  await phone.context().close();
});

test("RF-IN-11 RF-GE-02: una foto que no salió se reintenta, y si la compu ya pasó a otro pedido no la toma", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await askPhone(window);
  await phone.route("**/api/receive/phonePhoto*", (route) => route.abort("connectionreset"));
  await shoot(phone);
  const lost = phone.getByRole("alert").filter({ hasText: "No se pudo mandar la foto a la computadora" });
  await expect(lost).toBeVisible({ timeout: 15_000 });
  await phone.unroute("**/api/receive/phonePhoto*");
  // The computer leaves that ask and makes another one.
  await window.getByRole("button", { name: "Usar la computadora" }).click();
  await askPhone(window);
  await cameraOf(phone).waitFor();
  const forwarded = phone.waitForResponse((response) => response.url().includes("/api/receive/phonePhoto"));
  await lost
    .getByRole("button", { name: "Reintentar" })
    .evaluate((button: HTMLButtonElement) => button.click());
  expect((await forwarded).status()).toBe(200);
  await page.waitForTimeout(1000);
  await expect(window.getByText("Sacá la foto con el celular")).toBeVisible();
  await expect(sentIn(window)).toBeHidden();
  await phone.context().close();
});

test("RF-GE-06: con la cámara de la compu bloqueada, también se puede pedir al celular", async ({
  page,
  browser,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
  });
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await byComputer(window);
  await expect(window.getByText("La cámara está bloqueada")).toBeVisible();
  await askPhone(window);
  await expect(cameraOf(phone)).toBeVisible();
  await window.getByRole("button", { name: "Cancelar" }).click();
  await phone.context().close();
});

test("RF-IN-11 RF-US-06: sin celular conectado, la ventana de la foto lo conecta con el QR y sigue con él", async ({
  page,
  browser,
}) => {
  const phone = await phoneWithFingerprint(browser);
  // Ferrebress is closed on the phone.
  await phone.goto("about:blank");
  const { window } = await openPhoto(page);
  const code = nextCode(page, "/api/login/connect/code");
  await window.getByRole("button", { name: "Usar el celular" }).click();
  await expect(window.getByText("Conectá el tuyo y sacá la foto con él.")).toBeVisible();
  await phone.goto(await code);
  await expect(window.getByText("Sacá la foto con el celular")).toBeVisible({ timeout: 15_000 });
  await expect(cameraOf(phone)).toBeVisible();
  await phone.context().close();
});

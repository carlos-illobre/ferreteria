// RF-IN-11 RF-US-04 RF-GE-02 (ADR-0030 §1 §3): the photo the computer asked the phone for is not lost when one of the two
// closes its channel meanwhile: the phone locks right after the shot, or the computer's tab is hidden as it goes by.
import { expect, test } from "@playwright/test";
import { askPhone, cameraOf, openPhoto, phoneOnSell, sentIn, setVisible, shoot } from "./phonePhotoSteps";

test("RF-IN-11: el celular se bloquea apenas sacó la foto, y la compu la recibe igual", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await askPhone(window);
  let letGo = (): void => undefined;
  const locked = new Promise<void>((resolve) => (letGo = resolve));
  await phone.route("**/api/receive/phonePhoto*", async (route) => {
    await locked;
    await route.continue();
  });
  await shoot(phone);
  await setVisible(phone, false);
  await expect(window.getByText("No hay ningún celular conectado")).toBeVisible();
  letGo();
  await expect(sentIn(window)).toBeVisible();
  await expect(window.getByRole("button", { name: "Usar esta foto" })).toBeEnabled();
  await phone.context().close();
});

test("RF-IN-11: la foto que pasó con la pestaña de la compu oculta llega al volver a ella", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await askPhone(window);
  await cameraOf(phone).waitFor();
  await setVisible(page, false);
  await shoot(phone);
  await expect(phone.getByText("Listo: la foto llegó a la computadora")).toBeVisible();
  await setVisible(page, true);
  await expect(sentIn(window)).toBeVisible();
  await expect(cameraOf(phone)).toBeHidden();
  await phone.context().close();
});

test("RF-IN-11: mientras espera, la compu deja pedirla de nuevo: con la cámara ya abierta no cambia nada, y si se cerró sin que se entere, se abre", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await askPhone(window);
  await cameraOf(phone).waitFor();
  await window.getByRole("button", { name: "Pedirla de nuevo" }).click();
  await page.waitForTimeout(500);
  await expect(cameraOf(phone)).toHaveCount(1);
  await setVisible(page, false);
  await cameraOf(phone).getByRole("button", { name: "Cerrar" }).click();
  await expect(cameraOf(phone)).toBeHidden();
  await setVisible(page, true);
  await expect(cameraOf(phone)).toBeVisible();
  await shoot(phone);
  await expect(sentIn(window)).toBeVisible();
  await phone.context().close();
});

test("RF-GE-19: cancelada con el celular bloqueado, al volver se cierra su cámara; si la compu la sigue esperando, no", async ({
  page,
  browser,
}) => {
  test.slow();
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  await askPhone(window);
  await cameraOf(phone).waitFor();
  await setVisible(phone, false);
  await setVisible(phone, true);
  await page.waitForTimeout(6000);
  await expect(cameraOf(phone)).toBeVisible();
  await setVisible(phone, false);
  await window.getByRole("button", { name: "Cancelar" }).click();
  await setVisible(phone, true);
  await expect(cameraOf(phone)).toBeHidden({ timeout: 8000 });
  await phone.context().close();
});

test("RF-GE-19: un pedido que tardó en salir no reabre la cámara del celular después de cancelarlo", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window } = await openPhoto(page);
  let isFirst = true;
  await page.route("**/api/receive/askPhoto", async (route) => {
    if (isFirst) {
      isFirst = false;
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    await route.continue();
  });
  await askPhone(window);
  await window.getByRole("button", { name: "Pedirla de nuevo" }).click();
  await cameraOf(phone).waitFor();
  const ended = page.waitForResponse(
    (response) =>
      response.url().endsWith("/askPhoto") && response.request().postDataJSON()["isOpen"] === false,
  );
  await window.getByRole("button", { name: "Cancelar" }).click();
  await ended;
  await expect(cameraOf(phone)).toBeHidden();
  await page.waitForTimeout(3500);
  await expect(cameraOf(phone)).toBeHidden();
  await phone.context().close();
});

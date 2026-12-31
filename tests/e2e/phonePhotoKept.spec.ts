// RF-IN-11 RF-US-04 RF-GE-02 (ADR-0030 §1 §3): the photo the computer asked the phone for is not lost when one of the two
// closes its channel meanwhile: the phone locks right after the shot, or the computer's tab is hidden as it goes by.
import { expect, test, type Page } from "@playwright/test";
import { askPhone, cameraOf, openPhoto, phoneOnSell, shoot } from "./phonePhotoSteps";

// As a locked phone or a tab left behind: the page goes on, its channel closes.
const setVisible = (page: Page, isVisible: boolean): Promise<void> =>
  page.evaluate(
    (state) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
      document.dispatchEvent(new Event("visibilitychange"));
    },
    isVisible ? "visible" : "hidden",
  );

test("RF-IN-11: el celular se bloquea apenas sacó la foto, y la compu la recibe igual", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window, name } = await openPhoto(page);
  await askPhone(window);
  let letGo = (): void => undefined;
  const locked = new Promise<void>((resolve) => (letGo = resolve));
  await phone.route("**/api/catalog/productPhoto", async (route) => {
    await locked;
    await route.continue();
  });
  await shoot(phone);
  await setVisible(phone, false);
  await expect(window.getByText("No hay ningún celular conectado")).toBeVisible();
  letGo();
  await expect(window.getByRole("img", { name: `La foto de ${name}` })).toBeVisible();
  await expect(window.getByRole("button", { name: "Usar esta foto" })).toBeEnabled();
  await phone.context().close();
});

test("RF-IN-11: la foto que pasó con la pestaña de la compu oculta llega al volver a ella", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window, name } = await openPhoto(page);
  await askPhone(window);
  await cameraOf(phone).waitFor();
  await setVisible(page, false);
  await shoot(phone);
  await expect(phone.getByText("Listo: la foto llegó a la computadora")).toBeVisible();
  await setVisible(page, true);
  await expect(window.getByRole("img", { name: `La foto de ${name}` })).toBeVisible();
  await expect(cameraOf(phone)).toBeHidden();
  await phone.context().close();
});

test("RF-IN-11: mientras espera, la compu deja pedirla de nuevo: con la cámara ya abierta no cambia nada, y si se cerró sin que se entere, se abre", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  const { window, name } = await openPhoto(page);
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
  await expect(window.getByRole("img", { name: `La foto de ${name}` })).toBeVisible();
  await phone.context().close();
});

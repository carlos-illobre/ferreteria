// RF-GE-19 RF-US-04: the steps of a photo asked to the phone, on both devices, a product's unless its window's title is given.
import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

export const phoneOnSell = async (browser: Browser): Promise<Page> => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  return phone;
};

// The computer's window for the first product without a photo, and its name.
export const openPhoto = async (page: Page): Promise<{ window: Locator; name: string }> => {
  await signedIn(page, "/catalog");
  const camera = page.getByRole("button", { name: /^Sacarle una foto a/ }).first();
  const name = ((await camera.getAttribute("aria-label")) ?? "").replace("Sacarle una foto a ", "");
  await camera.click();
  return { window: page.getByRole("dialog", { name: "Sacarle una foto" }), name };
};

export const askPhone = async (window: Locator): Promise<void> => {
  await window.getByRole("button", { name: /Usar el celular/ }).click();
  await expect(window.getByText("Sacá la foto con el celular")).toBeVisible();
};

export const cameraOf = (phone: Page, title = "Sacarle una foto"): Locator =>
  phone.getByRole("dialog", { name: title });

// The shutter does nothing until the camera shows an image.
export const shoot = async (phone: Page, title?: string): Promise<void> => {
  const camera = cameraOf(phone, title);
  await expect
    .poll(() => camera.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth))
    .toBeGreaterThan(0);
  await camera.getByRole("button", { name: "Sacar la foto" }).click();
  await expect(camera).toBeHidden();
};

// As a locked phone or a tab left behind: the page goes on, its channel closes.
export const setVisible = (page: Page, isVisible: boolean): Promise<void> =>
  page.evaluate(
    (state) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
      document.dispatchEvent(new Event("visibilitychange"));
    },
    isVisible ? "visible" : "hidden",
  );

// The photo that came from the phone, to check it.
export const sentIn = (window: Locator): Locator =>
  window.getByRole("img", { name: /^La foto que sacó el celular/ });

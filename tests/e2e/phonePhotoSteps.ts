// RF-IN-11 RF-US-04: the steps of the photo of a product asked to the phone, on both devices (phoneProductPhoto.spec.ts).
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

export const cameraOf = (phone: Page): Locator => phone.getByRole("dialog", { name: "Sacarle una foto" });

// The shutter does nothing until the camera shows an image.
export const shoot = async (phone: Page): Promise<void> => {
  const camera = cameraOf(phone);
  await expect
    .poll(() => camera.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth))
    .toBeGreaterThan(0);
  await camera.getByRole("button", { name: "Sacar la foto" }).click();
  await expect(camera).toBeHidden();
};

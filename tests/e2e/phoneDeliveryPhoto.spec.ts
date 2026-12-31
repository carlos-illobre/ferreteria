// CU-13 step 1 RF-CO-02 RF-US-04 (ADR-0030 §2): on the computer, Recepción asks the user's phone for the delivery note's
// photo; what it shoots is read on the computer. Nothing is confirmed here (receive.spec.ts does).
import { expect, test } from "@playwright/test";
import { phoneOnSell } from "./phonePhotoSteps";
import { signedIn } from "./signedIn";

test("CU-13 RF-US-04: la foto del remito que saca el celular se lee en la compu", async ({
  page,
  browser,
}) => {
  const phone = await phoneOnSell(browser);
  await signedIn(page, "/receive");
  await expect(page.getByText("Celular conectado").last()).toBeVisible();
  await page.getByRole("button", { name: "Sacar la foto" }).click();
  const camera = phone.getByRole("dialog", { name: "Sacarle una foto al remito" });
  await expect
    .poll(() => camera.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth))
    .toBeGreaterThan(0);
  await camera.getByRole("button", { name: "Sacar la foto" }).click();
  await expect(phone.getByText("Listo: la foto llegó a la computadora")).toBeVisible();
  await expect(page.getByText("Tornillo autoperforante 8x1 (x100)", { exact: true })).toBeVisible();
  await phone.context().close();
});

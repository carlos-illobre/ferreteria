// RF-GE-19 RF-SC-35 RF-VE-01: scanning on the computer in a cut: its own camera is the only one, and the end of the cut does not stop it to ask.
import { expect, test } from "@playwright/test";
import { offlineComputer } from "./offlineComputer";

test.slow();

test("RF-GE-19 RF-SC-35: en un corte lee la cámara de la compu, y al volver internet sigue leyendo, sin preguntar", async ({
  browser,
}) => {
  const computer = await offlineComputer.open(browser);
  const { page, context } = computer;
  await offlineComputer.readyToCut(computer);
  await context.setOffline(true);
  await expect(page.getByText(/^Sin internet/).first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Escanear" }).first().click();
  const window = page.getByRole("dialog", { name: "Escanear" });
  await expect(window.locator("video")).toBeVisible();
  await context.setOffline(false);
  await page.evaluate(() => dispatchEvent(new Event("online")));
  // With internet the phone is offered again: the screen knows it is back.
  await expect(window.getByRole("button", { name: /celular/ })).toBeVisible({ timeout: 30_000 });
  await expect(window.locator("video")).toBeVisible();
  await expect(window.getByText("¿Con qué cámara?")).toHaveCount(0);
  await computer.close();
});

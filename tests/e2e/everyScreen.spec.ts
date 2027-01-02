// RF-PR-12 RF-GE-06 RF-US-08 RF-US-12: what holds on every screen, on the real backend: the eye that hides the
// internal amounts, the camera's window when Chrome blocks it, no user manual and no install notice of our own.
import { expect, test } from "@playwright/test";
import { byComputer } from "./byComputer";
import { signedIn } from "./signedIn";

test("RF-PR-12: el ojo oculta los importes internos y la elección se recuerda", async ({ page }) => {
  const debit = async (): Promise<ReturnType<typeof page.getByRole>> => {
    await page.getByRole("radio", { name: "Día" }).click();
    await page.getByRole("button", { name: /^Ventas(\s*\$|$)/ }).click();
    return page.getByRole("dialog", { name: "Ventas" }).getByRole("row").filter({ hasText: "Débito" });
  };
  await signedIn(page, "/reports");
  await expect(await debit()).toContainText("$ 37.000");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ocultar los importes" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Mostrar los importes" })).toBeVisible();
  await expect(await debit()).not.toContainText("37.000");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Mostrar los importes" }).click();
});

test("RF-GE-06: con la cámara bloqueada, la ventana lo dice con los pasos y «Reintentar»", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("Denied", "NotAllowedError"));
  });
  await signedIn(page, "/invoices");
  await page.getByRole("button", { name: "Fotografiar una factura" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto a la factura" });
  await byComputer(camera);
  await expect(camera.getByText("La cámara está bloqueada")).toBeVisible();
  await expect(camera.getByText("Chrome no deja usar la cámara. Para habilitarla:")).toBeVisible();
  await expect(camera.getByRole("button", { name: "Reintentar" })).toBeVisible();
});

test("RF-US-08 RF-US-12: el ingreso no ofrece manual ni aviso para instalar; Chrome la instala con el manifiesto", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
  await expect(page.getByText(/manual/i)).toHaveCount(0);
  await expect(page.getByText(/instal/i)).toHaveCount(0);
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({ name: "Ferrebress", display: "standalone" });
});

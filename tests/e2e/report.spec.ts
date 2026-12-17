// RF-EM-01, RF-EM-02, CU-17: report an error from Vender with the screen's capture; it is saved with who, when
// and from where, and Sugerencias shows it with its capture, served by the backend.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

test("RF-EM-01: reportar un error desde Vender, con la captura", async ({ page }) => {
  // One per run, so that --repeat-each on the same database finds its own report.
  const message = `El total no cambió al cobrar con Mercado Pago ${test.info().repeatEachIndex + 1}`;
  await signedIn(page, "/sell");
  await page.getByText("Lo que lleva").first().waitFor();
  await page.getByRole("button", { name: "Reportar un error o una mejora" }).click();
  const dialog = page.getByRole("dialog", { name: "Reportar un error o una mejora" });
  // The dialog opens once the screen is drawn (ADR-0038): CPU work that a busy machine stretches well past
  // expect's 5 s, so wait for it to open within the test's own time, like a page load.
  await dialog.waitFor();
  await expect(dialog.locator("figure img")).toHaveCount(1);
  await expect(dialog.locator("figcaption")).toHaveText("Vender");
  await dialog.getByLabel("Qué pasó").fill(message);
  await dialog.getByRole("button", { name: "Mandar" }).click();
  await expect(page.getByText("Se mandó el error. Gracias por avisar")).toBeVisible();
  await expect(dialog).toBeHidden();

  await page.goto("/feedback");
  await page.getByRole("button", { name: new RegExp(`^${message}\\b`) }).click();
  const side = page.locator("aside");
  await expect(side.getByText("usuario1@ejemplo.com")).toBeVisible();
  await expect(side.getByText("Hoy, 12:00", { exact: true })).toBeVisible();
  await expect(side.getByRole("button", { name: "Vender", exact: true })).toBeVisible();
  const capture = side.locator("figure img");
  await expect(capture).toHaveAttribute("src", /^\/api\/files\/[0-9a-f]{64}\.webp$/);
  await expect
    .poll(() => capture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await capture.screenshot({ path: test.info().outputPath("capture.png") });
});

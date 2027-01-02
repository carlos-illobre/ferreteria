// CU-15 CU-18 RF-CO-04 RF-GE-07: in Facturas, photograph an invoice with the camera, check what was read, pick its
// supplier and save it to be paid; then mark it paid. Each change is sent once its «Deshacer» goes by.
import { byComputer } from "./byComputer";
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

// The invented reader reads this invoice from any photo; its supplier is not in the list.
const number = "A 0001-00005679";

const saved = (page: Page, action: string): Promise<unknown> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/invoices/${action}`) && response.ok());

test("RF-CO-04: fotografiar una factura, guardarla para pagar y marcarla pagada", async ({ page }) => {
  await signedIn(page, "/invoices");
  await page.getByRole("button", { name: "Fotografiar una factura" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto a la factura" });
  await byComputer(camera);
  await camera
    .locator("video")
    .evaluate(
      (video: HTMLVideoElement) =>
        new Promise((resolve) =>
          video.videoWidth ? resolve(true) : video.addEventListener("playing", resolve),
        ),
    );
  await camera.getByRole("button", { name: "Sacar la foto" }).click();
  await camera.getByRole("button", { name: "Usar esta foto" }).click();

  const review = page.getByRole("dialog", { name: "Revisá la factura" });
  await expect(review.getByRole("textbox", { name: "Número" })).toHaveValue(number);
  // RF-GE-14: too soon, it says what is missing.
  await review.getByRole("button", { name: "Guardar" }).click();
  await expect(review.getByRole("status")).toHaveText("Falta el proveedor.");
  await review.getByRole("button", { name: "Elegí el proveedor" }).click();
  await page.getByRole("option", { name: "ERPA" }).click();
  const added = saved(page, "add");
  await review.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Se guardó la factura de ERPA: queda para pagar")).toBeVisible();
  await added;

  await page.reload();
  await page.getByRole("radio", { name: "Lista" }).click();
  const row = page.getByRole("row").filter({ hasText: number });
  const paid = saved(page, "markPaid");
  await row.getByRole("button", { name: "Marcar pagada" }).click();
  await paid;
  await page.reload();
  await page.getByRole("radio", { name: /^Pagadas/ }).click();
  await expect(page.getByRole("row").filter({ hasText: number })).toContainText("Pagada hoy");
});

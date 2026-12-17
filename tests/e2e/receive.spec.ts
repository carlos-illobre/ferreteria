// CU-13 RF-CO-02 RF-CO-04 RF-CO-06 RF-CO-07 RF-IN-09: in Recepción, read a delivery note from a photo, check it
// against the supplier's open order and confirm it; once its «Deshacer» goes by, the order is received in part and
// the invoice that came with it is in Facturas.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

// Any photo: the invented reader reads the same delivery note (db/seed receive: «Proveedor de prueba», order
// P-0038).
const photo = {
  name: "remito.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
};

test("CU-13: recibir un pedido", async ({ page }) => {
  await signedIn(page, "/receive");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Subir un archivo" }).click();
  await (await chooser).setFiles(photo);

  await expect(page.getByText("Tornillo autoperforante 8x1 (x100)", { exact: true })).toBeVisible();
  await expect(page.getByText("Pediste 3")).toBeVisible();
  await expect(page.getByText("Sin producto: se crea provisorio")).toBeVisible();
  const saved = page.waitForResponse(
    (response) => response.url().endsWith("/api/receive/save") && response.ok(),
  );
  await page.getByRole("button", { name: "Confirmar y sumar al stock" }).click();
  await expect(
    page.getByText("El pedido P-0038 quedó recibido parcial · 3 avisos en Anomalías"),
  ).toBeVisible();
  await saved;

  await page.goto("/order/P-0038");
  await expect(page.getByText("Recibido parcial").first()).toBeVisible();
  await page.goto("/invoices");
  await page.getByRole("radio", { name: "Lista" }).click();
  await expect(page.getByRole("row").filter({ hasText: "A 0001-00005678" })).toContainText(
    "Proveedor de prueba",
  );
});

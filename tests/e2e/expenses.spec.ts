// CU-15 CU-18 RF-RE-03 RF-GE-07: in Costos fijos, confirm a recurring cost with one tap and anotar one from the
// photo of its receipt. Each change is sent once its «Deshacer» goes by.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

// Any photo will do: the invented reader reads November's gas bill.
const photo = "src/frontend/features/login/assets/local.jpg";

const saved = (page: Page, action: string): Promise<unknown> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/expenses/${action}`) && response.ok());

test("RF-RE-03: confirmar un costo que se repite", async ({ page }) => {
  await signedIn(page, "/expenses");
  await page.getByRole("radio", { name: "Lista" }).click();
  const water = page.getByText("Agua", { exact: true });
  await expect(water).toHaveCount(1);
  const confirmed = saved(page, "confirm");
  await page.getByRole("button", { name: "Confirmar" }).first().click();
  await expect(page.getByText("Se confirmó «Agua»")).toBeVisible();
  await confirmed;
  await page.reload();
  await expect(page.getByRole("row").filter({ hasText: "Agua" })).toContainText("16/12");
});

test("RF-RE-03: anotar un costo con la foto del comprobante", async ({ page }) => {
  await signedIn(page, "/expenses");
  await page.getByRole("button", { name: "Anotar un costo fijo" }).click();
  const dialog = page.getByRole("dialog", { name: "Anotar un costo fijo" });
  const chooser = page.waitForEvent("filechooser");
  await dialog.getByRole("button", { name: "Subir un archivo" }).click();
  await (await chooser).setFiles(photo);
  await expect(dialog.getByText("Se leyó el comprobante")).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Qué fue" })).toHaveValue("Gas · factura de noviembre");
  const added = saved(page, "add");
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await added;
  await page.reload();
  await page.getByRole("radio", { name: "Lista" }).click();
  await expect(page.getByText("Gas · factura de noviembre")).toBeVisible();
});

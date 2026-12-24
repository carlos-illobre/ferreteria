// CU-22 RF-PN-06 RF-PN-08 RF-GE-04: Procesos against the server: a change is saved as a new version, and what was not saved
// comes back in the editor after reloading the page (the same as «Actualizar»); its own save is not said as
// someone else's (RF-PN-08).
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const editReception = async (page: Page): Promise<void> => {
  await signedIn(page, "/processes");
  await page.getByRole("button", { name: /^Recepción de mercadería/ }).click();
  await page.locator(".bpmnShape").first().waitFor();
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("button", { name: /^Agregar carril/ }).click();
  await expect(page.getByText("Sin guardar")).toBeVisible();
};

test("RF-PN-06: un cambio se guarda en el servidor como versión nueva", async ({ page }) => {
  await editReception(page);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Listo: se guardó el diagrama.")).toBeVisible();
  await expect(page.getByText("Guardado", { exact: true })).toBeVisible();
  // RF-PN-08: the server tells this screen of its own save too; it is not said as someone else's.
  await expect(page.getByText(/guardó cambios en este diagrama/)).toHaveCount(0);
  await page.getByRole("button", { name: "Listo" }).click();
  await page.getByRole("button", { name: "Versiones" }).click();
  await expect(page.getByText("Versión 1").first()).toBeVisible();
});

test("RF-GE-04: lo que no se guardó vuelve en el editor al recargar", async ({ page }) => {
  await editReception(page);
  await page.reload();
  await expect(page.getByText("Sin guardar")).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar", exact: true })).toBeEnabled();
});

// CU-09 CU-14 RF-VE-04 RF-CC-01 against the real backend: a new customer loaded from the sale in progress, without leaving it;
// whoever may not change customers is not offered it.
import { expect, test } from "@playwright/test";
import { e2eCarefulToken } from "./e2eSession";
import { signedIn } from "./signedIn";

test("RF-VE-04: cargar un cliente nuevo desde la venta, que queda elegido y la venta sigue", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("cable");
  await page.getByRole("option", { name: /Cable unipolar/ }).click();
  await page.getByRole("button", { name: /Cliente de mostrador/ }).click();
  const list = page.getByRole("dialog", { name: "Cliente de la venta" });
  await list.getByPlaceholder("Buscar por nombre").fill("Taller Inventado");
  await expect(list.getByText("Ningún cliente con ese nombre.")).toBeVisible();
  await list.getByRole("button", { name: "Nuevo cliente" }).click();
  const form = page.getByRole("dialog", { name: "Nuevo cliente" });
  await expect(form.getByLabel("Nombre")).toHaveValue("Taller Inventado");
  await form.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Se cargó «Taller Inventado» y quedó en la venta")).toBeVisible();
  await expect(page.getByRole("button", { name: /Taller Inventado.*Factura B/ })).toBeVisible();
  await expect(page.getByText(/Cable unipolar/).first()).toBeVisible();

  await page.goto("/customers");
  await expect(page.getByText("Taller Inventado").first()).toBeVisible();
});

test("RF-US-22: sin «Cambiar clientes», no se ofrece", async ({ page }) => {
  await signedIn(page, "/sell", e2eCarefulToken);
  await page.getByRole("button", { name: /Cliente de mostrador/ }).click();
  const list = page.getByRole("dialog", { name: "Cliente de la venta" });
  await expect(list.getByPlaceholder("Buscar por nombre")).toBeVisible();
  await expect(list.getByRole("button", { name: "Nuevo cliente" })).toHaveCount(0);
});

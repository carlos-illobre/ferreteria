// CU-16 RF-RE-01 RF-RE-02 RF-RE-03: Reportes against the real backend: the period changes every number, today's sales
// by payment method and the month's result after the fixed costs paid, from the invented data.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

test("RF-RE-01 RF-RE-02: las ventas de hoy por medio de pago", async ({ page }) => {
  await signedIn(page, "/reports");
  await expect(page.getByText("Diciembre", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: "Día" }).click();
  await expect(page.getByText("Hoy, miércoles 16/12")).toBeVisible();
  await page.getByRole("button", { name: /^Ventas(\s*\$|$)/ }).click();
  const detail = page.getByRole("dialog", { name: "Ventas" });
  await expect(detail.getByRole("row").filter({ hasText: "Débito" })).toContainText("$ 37.000");
});

test("RF-RE-03: el resultado del mes descuenta los costos fijos pagados", async ({ page }) => {
  await signedIn(page, "/reports");
  await page.getByRole("button", { name: /^Resultado(\s*\$|$)/ }).click();
  const detail = page.getByRole("dialog", { name: "Resultado" });
  await expect(detail.getByText("Alquiler")).toBeVisible();
  await expect(detail.getByText("− $ 850.000")).toBeVisible();
});

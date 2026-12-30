// CU-09 RF-PR-02 RF-PR-06 RF-GE-04: Vender against the real backend: a sale put together and charged, the markup
// kept for the product's next sale, and the sale in progress still there after reloading.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";
import { chargeSale } from "./confirmCharge";

const add = async (page: Page, search: string, product: RegExp): Promise<void> => {
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill(search);
  await page.getByRole("option", { name: product }).click();
};

test("CU-09: vender y cobrar; el % elegido queda para la próxima venta", async ({ page }) => {
  await signedIn(page, "/sell");
  await add(page, "silicona acetica", /Silicona acética/);
  // Never sold: no markup yet (RF-PR-03).
  await expect(page.getByRole("button", { name: /^Falta el precio/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Cobrar \$/ })).toHaveCount(0);
  await page.getByRole("radio", { name: /^100/ }).click();
  const charged = page.waitForResponse((response) => response.url().endsWith("/api/sell/charge"));
  // 3 136,60 × 2 × 1,21 = 7 590,57, rounded up to $ 1000 (RF-PR-06).
  await chargeSale(page, "Cobrar $ 8.000 · Efectivo");
  await expect(page.getByText("Cobrado · $ 8.000")).toBeVisible();
  expect((await charged).ok()).toBe(true);

  await page.reload();
  await add(page, "silicona acetica", /Silicona acética/);
  await expect(page.getByRole("radio", { name: /^100/ })).toBeChecked();
});

test("RF-GE-04: la venta que se estaba armando sigue ahí al recargar", async ({ page }) => {
  await signedIn(page, "/sell");
  await add(page, "cable", /Cable unipolar/);
  await page.getByRole("radio", { name: /^200/ }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Cable unipolar 2,5 mm² celeste", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: /^200/ })).toBeChecked();
});

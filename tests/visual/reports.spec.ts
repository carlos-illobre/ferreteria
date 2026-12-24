// CU-16 Reportes (/reports): the approved look of the screen, its views and its layers.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openReports = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/reports", { mode, ready: "Lo más vendido" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openReports(page, mode);
    await shot(page, "reports-default");
  });
}

test.describe("views and layers", () => {
  test.beforeEach(({ page }) => openReports(page));

  // The phone shows «El negocio» under the chart, with no switch.
  test("business (computer)", async ({ page }) => {
    test.skip(isPhone());
    await page.getByRole("radio", { name: "El negocio" }).click();
    await shot(page, "reports-business");
  });

  // Today's fixed costs outweigh its profit: the result is negative, with its minus sign in the error color (CU-16).
  test("day, negative result", async ({ page }) => {
    await page.getByRole("radio", { name: "Día" }).click();
    await page.getByText("Hoy, viernes 11/12").waitFor();
    await shot(page, "reports-day");
  });

  test("detail", async ({ page }) => {
    // The card's button: «Ventas» on the computer, its whole text on the phone.
    await page.getByRole("button", { name: /^Ventas(\s*\$|$)/ }).click();
    await page.getByRole("dialog", { name: "Ventas" }).waitFor();
    await shot(page, "reports-detail");
  });

  // Each detail explains its own number: how the profit is made, and the result after the fixed costs.
  for (const [name, card] of [
    ["profit", "Ganancia estimada"],
    ["result", "Resultado"],
  ] as const) {
    test(`detail of ${card}`, async ({ page }) => {
      await page.getByRole("button", { name: new RegExp(`^${card}(\\s*−?\\$|$)`) }).click();
      await page.getByRole("dialog", { name: card }).waitFor();
      await shot(page, `reports-detail-${name}`);
    });
  }
});

// RF-RE-02 RF-AN-04: someone who sees no kind of anomaly (the mocks' «mock-permissions») gets no box about them.
test("business, without anomalies", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("/|mock-permissions", '["reports.view"]'));
  await openReports(page);
  if (isPhone()) await page.getByText("Se debe a proveedores").scrollIntoViewIfNeeded();
  else await page.getByRole("radio", { name: "El negocio" }).click();
  await shot(page, "reports-without-anomalies");
});

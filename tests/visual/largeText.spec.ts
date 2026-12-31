// RF-CF-28 «Letra grande»: the approved look of the main screens of that mode, only on the computer and in light mode.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { payslipSteps } from "./payslipSteps";
import { shot as shotOf } from "./shot";

test.beforeEach(async ({ page }) => {
  test.skip(isPhone());
  await page.addInitScript(() => localStorage.setItem("/|ui-text", "large"));
});

// The mouse off the menu.
const shot = (page: Page, name: string): Promise<void> => shotOf(page, name, { mouse: [1364, 4] });

const screens = [
  ["sell", "/sell", "Cómo sale el total"],
  ["catalog", "/catalog", "Precio de lista"],
  ["reports", "/reports", "Lo más vendido"],
  ["sales", "/sales", "Tendría que haber"],
  ["invoices", "/invoices", "Se debe a cada proveedor"],
  ["expenses", "/expenses", "Por categoría"],
  ["customers", "/customers", "Te deben en total"],
  ["settings", "/settings", "Cómo se ve"],
] as const;
for (const [name, path, ready] of screens)
  test(name, async ({ page }) => {
    await open(page, path, { ready });
    await shot(page, `large-${name}`);
  });

test("reports, the business", async ({ page }) => {
  await open(page, "/reports", { ready: "Lo más vendido" });
  await page.getByRole("radio", { name: "El negocio" }).click();
  await shot(page, "large-reports-business");
});

const salaries = (page: Page, path: string, ready: string): Promise<void> =>
  payslipSteps.openShown(page, path, { ready });

// The minimized menu, over the screen, with its names.
test("the menu, under the mouse", async ({ page }) => {
  await open(page, "/reports", { ready: "Lo más vendido" });
  await shotOf(page, "large-menu", { mouse: [38, 300] });
});

test("a receipt", async ({ page }) => {
  await salaries(page, "/payslip/carla-12", "Cobra en mano");
  await shot(page, "large-payslip");
});

test("an employee", async ({ page }) => {
  await salaries(page, "/employee/bruno", "Sus datos");
  await shot(page, "large-employee");
});

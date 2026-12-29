// RF-EM-02 RF-RS-45 (S14 SRV-1, UI-2): a report takes no picture of a screen with salaries, neither one that opens meanwhile.
import { expect, test } from "@playwright/test";
import { e2ePayrollToken } from "./e2eSession";
import { payslipSteps } from "./payslipSteps";
import { signedIn } from "./signedIn";

const { button } = payslipSteps;

test("S14 SRV-1 RF-EM-02: reportar desde una pantalla de sueldos no suma ninguna captura, y lo dice", async ({
  page,
}) => {
  await signedIn(page, "/employees", e2ePayrollToken);
  await button(page, "Reportar un error o una mejora").click();
  const dialog = page.getByRole("dialog", { name: "Reportar un error o una mejora" });
  await expect(dialog.getByText(/^Esta pantalla muestra sueldos/)).toBeVisible();
  await expect(dialog.locator("figure img")).toHaveCount(0);
});

test("S14 UI-2 RF-EM-02: una pantalla de sueldos que se abre mientras se prepara la captura la deja afuera, y lo dice", async ({
  page,
}) => {
  await signedIn(page, "/employees", e2ePayrollToken);
  await button(page, "Configuración").click();
  await expect(page.getByRole("heading", { name: "Configuración" }).first()).toBeVisible();
  // The capture's library, held back until they are among the salaries.
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  let isAsked = false;
  await page.route(/\.js$/, async (route) => {
    isAsked = true;
    await held;
    await route.continue();
  });
  await button(page, "Reportar un error o una mejora").click();
  await expect.poll(() => isAsked).toBe(true);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Empleados" }).first()).toBeVisible();
  release();
  const dialog = page.getByRole("dialog", { name: "Reportar un error o una mejora" });
  await expect(dialog.getByText(/^Esta pantalla muestra sueldos/)).toBeVisible({ timeout: 15_000 });
  await expect(dialog.locator("figure img")).toHaveCount(0);
});

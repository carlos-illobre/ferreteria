// CU-26 Recibos de sueldo (/payslips, /payslip/:id): the approved look of the receipts until they are approved.
import { test } from "@playwright/test";
import { open } from "./open";
import { payslipSteps } from "./payslipSteps";
import { shot } from "./shot";

const { openShown, write, button, row } = payslipSteps;

for (const mode of ["light", "dark"] as const)
  test(`default, ${mode}`, async ({ page }) => {
    await openShown(page, "/payslips", { ready: "Ana Ejemplo", mode });
    await shot(page, "payslips-receipts");
  });

test("a draft", async ({ page }) => {
  await openShown(page, "/payslip/carla-12", { ready: "Cobra en mano" });
  await shot(page, "payslips-draft");
  await button(page, "Borrar el borrador");
  await shot(page, "payslips-draft-delete");
});

test("a draft, hidden", async ({ page }) => {
  await open(page, "/payslip/carla-12", { ready: "Cobra en mano" });
  await shot(page, "payslips-draft-hidden");
});

test("to review, a line corrected, and approved", async ({ page }) => {
  await openShown(page, "/payslip/bruno-12", { ready: "Cobra en mano" });
  await shot(page, "payslips-review");
  await page.getByText("Horas extra al 50 %", { exact: true }).click();
  await write(page, "Importe corregido", "87.093,17");
  await write(page, "Por qué", "Dos de las horas fueron un domingo");
  await shot(page, "payslips-correct");
  await button(page, "Guardar");
  await page.getByText("Corregido: Dos de las horas fueron un domingo").waitFor();
  await page.getByText("Se calculó de nuevo").waitFor({ state: "hidden" });
  await shot(page, "payslips-corrected");
  await button(page, "Aprobar");
  await page.getByText("Aprobado", { exact: true }).waitFor();
  await page.getByText("Recibo aprobado").waitFor({ state: "hidden" });
  await shot(page, "payslips-approved");
});

test("the accountant's amount, and data missing", async ({ page }) => {
  await openShown(page, "/employee/bruno", { ready: "Sus datos" });
  await row(page, "Hace viajes largos, como chofer o ayudante");
  await page.getByRole("radio", { name: "Sí" }).click();
  await button(page, "Guardar");
  await page.getByText("Se guardó «Hace viajes largos").waitFor({ state: "hidden" });
  await page.evaluate(() => history.pushState(null, "", "/payslip/bruno-12"));
  await page.evaluate(() => dispatchEvent(new PopStateEvent("popstate")));
  await page.getByText("Lo que pone el contador").waitFor();
  await shot(page, "payslips-amount-missing");
  await row(page, "Kilometraje");
  await shot(page, "payslips-amount");
});

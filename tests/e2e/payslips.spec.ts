// CU-26 RF-RS-07 RF-RS-09 RF-RS-45 RF-RS-47 RF-RS-57 RF-RS-59 to RF-RS-63: Recibos de sueldo against the server: load a business with its
// logo and an employee, fill in what is missing, see what the salary is, agree on a pay, and who cannot open it.
import { expect, test } from "@playwright/test";
import { e2eAccountantToken, e2ePayrollToken, e2eToken } from "./e2eSession";
import { watchReach } from "./keyboardReach";
import { missedByArrows } from "./arrowsWalk";
import { walkBoxes } from "./keyboardWalks";
import { payslipSteps } from "./payslipSteps";
import { signedIn } from "./signedIn";

const photo = "src/frontend/features/login/assets/local.jpg";
const { button, show, addBusiness, addEmployee, fillOne, changePay } = payslipSteps;

test("RF-RS-07 RF-RS-59 RF-RS-61: un comercio, un empleado y lo que falta completar, hasta saber el sueldo", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await addBusiness(page);
  const chooser = page.waitForEvent("filechooser");
  await button(page, "Subir un logo").click();
  await (await chooser).setFiles(photo);
  await expect(page.getByAltText("Logo del comercio")).toBeVisible();
  await addEmployee(page);

  await button(page, "Ver qué falta").click();
  const count = page.getByText(/^\d+ datos? para completar/);
  await expect(count).toBeVisible();
  const missing = Number.parseInt(String(await count.textContent()), 10);
  for (let left = missing; left > 0; left -= 1) await fillOne(page, left);

  // RF-RS-47: hidden until asked for.
  await page.goto("/employees");
  await expect(page.getByText("$ ****").first()).toBeVisible();
  await show(page);
  await expect(page.getByText("$ 1.319.031,64")).toBeVisible();

  // RF-RS-57 RF-RS-63: another pay, and what the difference is has to be said.
  await page.getByText("Ana Ejemplo").click();
  await changePay(page);
  await page.getByLabel("Qué se acordó").click();
  await page.getByText("Un importe en mano").click();
  await page.getByLabel("Importe por mes").fill("1.900.000");
  await button(page, "Guardar").click();
  await expect(page.getByText("Sin completar")).toBeVisible();
  await button(page, "Completar").click();
  await page.getByRole("radio", { name: /Adicional voluntario/ }).click();
  await expect(page.getByText(/^Queda fijo en/)).toBeVisible();
  await button(page, "Guardar").click();
  await expect(page.getByText("Cobra más.")).toBeVisible();
  await expect(page.getByText("$ 1.900.000,00")).toBeVisible();

  // RF-RS-47: with the eye closed, its window covers the amount too, until its own eye is opened.
  await page.reload();
  await expect(page.getByText("$ ****").first()).toBeVisible();
  await changePay(page);
  const amount = page.getByLabel("Importe por mes");
  await expect(amount).toHaveValue("****");
  await expect(amount).not.toBeEditable();
  await button(page.getByRole("dialog"), "Mostrar los importes").click();
  await expect(amount).toHaveValue("1.900.000");
  await expect(amount).toBeEditable();

  // RF-TE-02 RF-TE-04: the employee's screen with the keyboard, as keyboardEveryScreen.spec.ts does with the others.
  await watchReach(page);
  await page.reload();
  await expect(page.getByText("Sueldo acordado", { exact: true })).toBeVisible();
  await walkBoxes(page);
  expect(await missedByArrows(page)).toEqual([]);
});

// With the business and the employee of the test above.
test("CU-26 RF-RS-24 RF-RS-25 RF-RS-26: uno prepara el recibo del mes; el contador corrige con su motivo y aprueba", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await signedIn(page, "/payslips", e2ePayrollToken);
  await show(page);
  await button(page, "Hacer los de diciembre").click();
  await page.getByText("Ana Ejemplo").click();
  // RF-RS-04 RF-RS-15: December waits for its yearly bonus.
  await expect(page.getByText("Falta un importe que pone el contador.")).toBeVisible();
  await button(page, "Completar").click();
  await button(page.getByRole("dialog", { name: "Aguinaldo" }), "No corresponde").click();
  await expect(page.getByText("$ 1.900.000,00")).toBeVisible();
  // RF-RS-13: one absence, seen at once and worked out again.
  const absences = page.getByText("¿Faltó sin justificar?").locator("xpath=ancestor::div[.//button][1]");
  await absences.getByRole("button", { name: "Más" }).click();
  await expect(page.getByText("Falta sin justificar", { exact: true })).toBeVisible();
  await expect(page.getByText("$ 1.900.000,00")).toHaveCount(0);
  await button(page, "Pasar a revisar").click();
  await expect(page.getByText("Para revisar", { exact: true })).toBeVisible();
  // RF-TE-02 RF-TE-04: with the keyboard, as keyboardEveryScreen.spec.ts does with the others.
  await watchReach(page);
  await page.reload();
  await expect(page.getByText("Para revisar", { exact: true })).toBeVisible();
  await walkBoxes(page);
  expect(await missedByArrows(page)).toEqual([]);
  for (const list of ["/payslips", "/employees"]) {
    await page.goto(list);
    await expect(page.getByText("Ana Ejemplo")).toBeVisible();
    await walkBoxes(page);
    expect(await missedByArrows(page)).toEqual([]);
  }

  await signedIn(page, "/payslips", e2eAccountantToken);
  await expect(button(page, /^Hacer/)).toHaveCount(0);
  await page.getByText("Ana Ejemplo").click();
  await show(page);
  await expect(button(page, "Volver a borrador")).toHaveCount(0);
  await page.getByText("Sueldo básico", { exact: true }).click();
  await page.getByLabel("Importe corregido").fill("1.400.000");
  await page.getByLabel("Por qué").fill("La categoría es otra");
  await button(page, "Guardar").click();
  await expect(page.getByText("Corregido: La categoría es otra")).toBeVisible();
  await expect(page.getByText("$ 1.400.000,00").first()).toBeVisible();
  await button(page, "Aprobar").click();
  await expect(page.getByText("Aprobado", { exact: true })).toBeVisible();

  // RF-RS-27: whoever prepares can take it back.
  await signedIn(page, "/payslips", e2ePayrollToken);
  await page.getByText("Ana Ejemplo").click();
  await button(page, "Volver a borrador").click();
  await expect(page.getByText("Borrador", { exact: true })).toBeVisible();
});

test("RF-RS-47: mostrar los importes en la sección no los muestra en las demás pantallas", async ({
  page,
}) => {
  await signedIn(page, "/employees", e2ePayrollToken);
  await show(page);
  await button(page, "Ocultar los importes").click();
  await show(page);
  // Closed there and opened again elsewhere: as the person had it.
  await page.goto("/settings");
  await expect(button(page, "Ocultar los importes")).toBeVisible();
  await button(page, "Ocultar los importes").click();
  await page.goto("/employees");
  await show(page);
  await page.goto("/settings");
  await expect(button(page, "Mostrar los importes")).toBeVisible();
});

test("RF-RS-01 RF-RS-45: se entra desde «RRHH», que no está para quien no tiene sus permisos", async ({
  page,
}) => {
  await signedIn(page, "/settings", e2ePayrollToken);
  await expect(button(page, "Costos")).toHaveCount(0);
  await button(page, "RRHH").click();
  await expect(page).toHaveURL(/\/payslips$/);
  await expect(page.getByRole("tab")).toHaveText(["Recibos", "Empleados", "Comercio", "Escala"]);
  await signedIn(page, "/settings", e2eToken);
  await expect(button(page, "RRHH")).toHaveCount(0);
  await button(page, "Costos").click();
  await expect(page).toHaveURL(/\/expenses$/);
  await expect(page.getByRole("tab")).toHaveCount(0);
});

test("RF-RS-45: con todos los permisos del negocio pero no los de sueldos, no se ve nada", async ({
  page,
}) => {
  await signedIn(page, "/employees", e2eToken);
  await expect(page.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
});

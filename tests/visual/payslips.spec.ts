// CU-26 Recibos de sueldo (/employees, /employee/:id, /business, /pay-scale, /pay-missing): the approved look of the data screens and
// their windows. The amounts open hidden (RF-RS-47): each test shows them, but the one that looks at that.
import { expect, test } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { payslipSteps } from "./payslipSteps";
import { shot } from "./shot";

const { openShown, write, button, row } = payslipSteps;

for (const mode of ["light", "dark"] as const)
  test(`default, ${mode}`, async ({ page }) => {
    await openShown(page, "/employees", { ready: "Ana Ejemplo", mode });
    await shot(page, "payslips-employees");
  });

test("the amounts, hidden when the section opens", async ({ page }) => {
  await open(page, "/employees", { ready: "Ana Ejemplo" });
  await shot(page, "payslips-employees-hidden");
});

test("an agreed pay, covered while the amounts are hidden", async ({ page }) => {
  await open(page, "/employee/bruno", { ready: "Sus datos" });
  await row(page, "Sueldo acordado");
  await shot(page, "payslips-agreed-pay-hidden");
});

test("a new employee", async ({ page }) => {
  await openShown(page, "/employees", { ready: "Ana Ejemplo" });
  await button(page, isPhone() ? "Agregar" : "Agregar un empleado");
  await shot(page, "payslips-employee-new");
});

// RF-GE-16: the calendar of a date's box, and the years to go far.
test("the day a new employee started, on the calendar", async ({ page }) => {
  await openShown(page, "/employees", { ready: "Ana Ejemplo" });
  await button(page, isPhone() ? "Agregar" : "Agregar un empleado");
  await page.getByLabel("Ingresó el").click();
  await page.getByRole("button", { name: "Diciembre 2026" }).waitFor();
  await shot(page, "payslips-date-days");
  await page.getByRole("button", { name: "Diciembre 2026" }).click();
  await shot(page, "payslips-date-years");
  await page.getByRole("button", { name: "2009", exact: true }).click();
  await shot(page, "payslips-date-months");
});

test("a CUIL that does not exist", async ({ page }) => {
  await openShown(page, "/employees", { ready: "Ana Ejemplo" });
  await button(page, isPhone() ? "Agregar" : "Agregar un empleado");
  // On the computer the window puts the cursor there a moment after it opens: what is typed before would land in it.
  if (!isPhone()) await expect(page.getByLabel("Apellido")).toBeFocused();
  await page.getByLabel("CUIL").fill("27-00000004-8");
  await write(page, "Ingresó el", "31/02/2026");
  // It is said on leaving the box.
  await page.getByLabel("Legajo").focus();
  await shot(page, "payslips-employee-mistyped");
});

// RF-GE-14: its button says what is missing, and each box, what to do.
test("an employee that cannot be saved yet", async ({ page }) => {
  await openShown(page, "/employees", { ready: "Ana Ejemplo" });
  await button(page, isPhone() ? "Agregar" : "Agregar un empleado");
  await page.getByLabel("Legajo").fill("004");
  await page.getByLabel("Ingresó el").fill("31/02/2026");
  await button(page, "Guardar");
  await page.getByText("Faltan el apellido, el nombre y el CUIL, y revisá la fecha de ingreso.").waitFor();
  await shot(page, "payslips-employee-lacking");
});

test.describe("an employee", () => {
  test.beforeEach(({ page }) => openShown(page, "/employee/bruno", { ready: "Sus datos" }));

  test("with an agreed pay", ({ page }) => shot(page, "payslips-employee"));

  test("its data", async ({ page }) => {
    await page.getByRole("button", { name: "Actualizar", exact: true }).first().click();
    await page.getByRole("dialog").waitFor();
    await shot(page, "payslips-employee-data");
  });

  test("the mail", async ({ page }) => {
    await button(page, "Cambiar el correo");
    await shot(page, "payslips-employee-email");
  });

  test("leaving", async ({ page }) => {
    await button(page, "Dejó de trabajar");
    await shot(page, "payslips-employee-leaving");
  });

  test("the category", async ({ page }) => {
    await row(page, "Categoría");
    await page.getByText("Vendedor D").waitFor();
    await shot(page, "payslips-category");
  });

  test("the agreed pay", async ({ page }) => {
    await row(page, "Sueldo acordado");
    await shot(page, "payslips-agreed-pay");
  });

  test("what the pay on top is", async ({ page }) => {
    await row(page, "Lo que cobra de más");
    await page.getByRole("radio", { name: /Adicional voluntario/ }).click();
    await page.getByText("Queda fijo en").waitFor();
    await shot(page, "payslips-agreed-kind");
  });
});

test.describe("the business", () => {
  test.beforeEach(({ page }) => openShown(page, "/business", { ready: "Cómo sale en el recibo" }));

  test("default", ({ page }) => shot(page, "payslips-business"));

  // RF-RS-08 RF-RS-73: answered in its row, what a «Sí» adds under it, and the long options under their name.
  test("a yes or no in its row", async ({ page }) => {
    const certificate = page.getByRole("radiogroup", { name: "Certificado MiPyME" });
    await certificate.scrollIntoViewIfNeeded();
    await certificate.getByRole("radio", { name: "Sí" }).click();
    await page.getByLabel("Hasta qué mes").fill("13/2027");
    await button(page, "Guardar");
    await page.getByText("Ese mes no se entiende").waitFor();
    await shot(page, "payslips-certificate");
    await page.getByText("Feriado que no se trabaja").scrollIntoViewIfNeeded();
    await shot(page, "payslips-choices");
  });

  // To the end: the last datum, and the margin under its card.
  test("scrolled to the end", async ({ page }) => {
    await page.getByText("Dónde va OSECAC en el gráfico").scrollIntoViewIfNeeded();
    await page.mouse.move(700, 400);
    await page.evaluate(() => {
      for (const one of document.querySelectorAll("section, section *, [class*=scroll]")) one.scrollTop = 1e6;
    });
    await shot(page, "payslips-business-end");
  });

  test("the contributions", async ({ page }) => {
    await row(page, "Contribuciones patronales");
    await shot(page, "payslips-contributions");
  });

  test("another one", async ({ page }) => {
    await button(page, "Agregar otro");
    await shot(page, "payslips-business-new");
  });
});

test.describe("the pay scale", () => {
  test.beforeEach(({ page }) => openShown(page, "/pay-scale", { ready: "Vendedor A" }));

  test("default", ({ page }) => shot(page, "payslips-scale"));

  test("a new one", async ({ page }) => {
    await button(page, "Cargar una nueva");
    await write(page, "Aumento no remunerativo", "80.000 60.000");
    await button(page, "Guardar");
    await page.getByText("Cada fila tiene que traer").scrollIntoViewIfNeeded();
    await shot(page, "payslips-scale-new");
  });
});

test("nothing missing", async ({ page }) => {
  await openShown(page, "/pay-missing", { ready: "No falta nada" });
  await shot(page, "payslips-missing-none");
});

test("what a new employee leaves to fill in", async ({ page }) => {
  await openShown(page, "/employees", { ready: "Ana Ejemplo" });
  await button(page, isPhone() ? "Agregar" : "Agregar un empleado");
  await page.getByLabel("Apellido").fill("Ejemplo");
  await page.getByLabel("Nombre", { exact: true }).fill("Dana");
  await page.getByLabel("CUIL").fill("27-00000004-9");
  await page.getByLabel("Legajo").fill("004");
  await page.getByLabel("Ingresó el").fill("01/12/2026");
  await button(page, "Guardar");
  await page.getByText("Dana Ejemplo").waitFor();
  await page.getByText("Se guardó el empleado").waitFor({ state: "hidden" });
  await shot(page, "payslips-employees-missing");
  await button(page, "Ver qué falta");
  await page.getByText("para completar una sola vez").waitFor();
  await shot(page, "payslips-missing");
});

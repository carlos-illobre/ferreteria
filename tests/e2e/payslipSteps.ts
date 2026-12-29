// End-to-end tests of Recibos de sueldo: what they do on its screens: load a business and an employee, and fill in what is missing.
import { expect, type Locator, type Page } from "@playwright/test";
import { e2ePayrollToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const button = (page: Page | Locator, name: string | RegExp): Locator =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const show = (page: Page): Promise<void> => button(page, "Mostrar los importes").click();

// A window puts the cursor in its first field a moment after it opens: what is typed before may land there.
const focused = (page: Page, label: string | RegExp): Promise<void> =>
  expect(page.getByRole("dialog").getByLabel(label)).toBeFocused();

const addBusiness = async (page: Page): Promise<void> => {
  await signedIn(page, "/business", e2ePayrollToken);
  await button(page, "Agregar el comercio").click();
  await focused(page, /^Nombre de fantasía/);
  await page.getByLabel("Razón social").fill("Comercio de Prueba S.R.L.");
  await page.getByLabel("CUIT").fill("30000000015");
  await page.getByLabel("Domicilio").fill("Calle Inventada 123");
  await page.getByLabel("Primer mes acá").fill("12/2026");
  await button(page, "Guardar").click();
  await expect(page.getByText("30-00000001-5")).toBeVisible();
};

const addEmployee = async (page: Page): Promise<void> => {
  await page.getByRole("tab", { name: "Empleados" }).click();
  await button(page, "Agregar un empleado").click();
  await focused(page, "Apellido");
  await page.getByLabel("Apellido").fill("Ejemplo");
  await page.getByLabel("Nombre", { exact: true }).fill("Ana");
  await page.getByLabel("CUIL").fill("27-00000001-4");
  await page.getByLabel("Legajo").fill("001");
  await page.getByLabel("Ingresó el").fill("01122021");
  // Without «Emitir» there is no mail to load (RF-RS-45).
  await expect(page.getByLabel("Correo")).toHaveCount(0);
  await page.getByLabel("Legajo").focus();
  await expect(page.getByLabel("Ingresó el")).toHaveValue("01/12/2021");
  await button(page, "Guardar").click();
  await expect(page.getByText("Faltan datos")).toBeVisible();
};

// What nobody proposes, as its window asks it.
const answers: Record<string, (page: Page) => Promise<void>> = {
  ART: async (page) => {
    await page.getByRole("textbox", { name: "Porcentaje" }).fill("3");
    await page.getByRole("textbox", { name: "Importe por empleado" }).fill("1.765");
  },
  "La Estrella": (page) => page.getByRole("textbox", { name: "De lo remunerativo" }).fill("1,6"),
  "Banco de los aportes": (page) => page.getByRole("textbox", { name: "Banco" }).fill("Banco de Prueba"),
  "Seguro del convenio": (page) =>
    page.getByRole("textbox", { name: "Por empleado y por mes" }).fill("6.000"),
  "Desde qué sueldo se mira Ganancias": (page) =>
    page.getByRole("textbox", { name: "Sueldo bruto" }).fill("3.500.000"),
  "Cuántas personas emplea": (page) => page.getByRole("textbox", { name: "Personas" }).fill("1"),
  "Obra social": (page) => page.getByRole("textbox", { name: "Nombre" }).fill("OSECAC"),
};
const yes = new Set(["Certificado MiPyME"]);

const fillOne = async (page: Page, left: number): Promise<void> => {
  const isProposed = (await button(page, "Confirmar").count()) > 0;
  if (isProposed) await button(page, "Confirmar").first().click();
  else {
    await button(page, "Completar").first().click();
    const dialog = page.getByRole("dialog");
    const title = String(await dialog.getAttribute("aria-label"));
    const answer = answers[title];
    if (answer) await answer(page);
    else await dialog.getByRole("radio", { name: yes.has(title) ? "Sí" : "No" }).click();
    await button(page, "Guardar").click();
  }
  const text = left === 1 ? "No falta nada" : new RegExp(`^${left - 1} datos? para completar`);
  await expect(page.getByText(text)).toBeVisible();
};

const changePay = (page: Page): Promise<void> =>
  page
    .getByText("Sueldo acordado", { exact: true })
    .locator("xpath=ancestor::div[.//button][1]")
    .getByRole("button")
    .click();

export const payslipSteps = { button, show, addBusiness, addEmployee, fillOne, changePay };

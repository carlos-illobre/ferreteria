// CU-26 RF-RS-07 RF-RS-09 RF-RS-45 RF-RS-47 RF-RS-57 RF-RS-59 to RF-RS-63: Recibos de sueldo against the server: load a business with its
// logo and an employee, fill in what is missing, see what the salary is, agree on a pay, and who cannot open it. The section is not on
// the menu yet: its screens open by their address.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { e2ePayrollToken, e2eToken } from "./e2eSession";
import { watchReach } from "./keyboardReach";
import { walkAll } from "./keyboardWalks";
import { signedIn } from "./signedIn";

const photo = "src/frontend/features/login/assets/local.jpg";
const button = (page: Page | Locator, name: string | RegExp): Locator =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const show = (page: Page): Promise<void> => button(page, "Mostrar los importes").click();

const addBusiness = async (page: Page): Promise<void> => {
  await signedIn(page, "/business", e2ePayrollToken);
  await button(page, "Agregar el comercio").click();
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
  await page.getByLabel("Apellido").fill("Ejemplo");
  await page.getByLabel("Nombre", { exact: true }).fill("Ana");
  await page.getByLabel("CUIL").fill("27-00000001-4");
  await page.getByLabel("Legajo").fill("001");
  await page.getByLabel("Ingresó el").fill("01/12/2021");
  // Without «Emitir» there is no mail to load (RF-RS-45).
  await expect(page.getByLabel("Correo")).toHaveCount(0);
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
  await walkAll(page);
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

test("RF-RS-45: con todos los permisos del negocio pero no los de sueldos, no se ve nada", async ({
  page,
}) => {
  await signedIn(page, "/employees", e2eToken);
  await expect(page.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
});

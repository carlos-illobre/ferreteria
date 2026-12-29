// CU-26 Recibos de sueldo (/employees, /employee/:id, /business, /pay-scale, /pay-missing): the approved look of the data screens and
// their windows. The amounts open hidden (RF-RS-47): each test shows them, but the one that looks at that.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

// With the keyboard gone from the eye, so its tip does not get in the shot.
const show = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Mostrar los importes" }).click();
  await page.mouse.move(0, 0);
  await page.getByRole("button", { name: "Ocultar los importes" }).blur();
  await page.getByRole("tooltip").waitFor({ state: "detached" });
};

const openShown = async (
  page: Page,
  path: string,
  { ready, mode = "light" }: { ready: string; mode?: Mode },
): Promise<void> => {
  await open(page, path, { mode, ready });
  await show(page);
};
// Written, and the cursor out: the window puts it in its own place a moment after it opens.
const write = async (page: Page, label: string, text: string): Promise<void> => {
  await page.getByLabel(label).fill(text);
  await page.getByLabel(label).blur();
};
const button = (page: Page, name: string): Promise<void> =>
  page.getByRole("button", { name, exact: true }).first().click();
const row = (page: Page, name: string): Promise<void> =>
  page
    .locator("div", { has: page.getByText(name, { exact: true }) })
    .last()
    .getByRole("button")
    .first()
    .click();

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

test("a CUIL that does not exist", async ({ page }) => {
  await openShown(page, "/employees", { ready: "Ana Ejemplo" });
  await button(page, isPhone() ? "Agregar" : "Agregar un empleado");
  await page.getByLabel("CUIL").fill("27-00000004-8");
  await write(page, "Ingresó el", "31/02/2026");
  await shot(page, "payslips-employee-mistyped");
});

test.describe("an employee", () => {
  test.beforeEach(({ page }) => openShown(page, "/employee/bruno", { ready: "Sus datos" }));

  test("with an agreed pay", ({ page }) => shot(page, "payslips-employee"));

  test("its data", async ({ page }) => {
    await page.getByRole("button", { name: "Cambiar", exact: true }).first().click();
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

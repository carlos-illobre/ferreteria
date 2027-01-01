// RF-GE-14: every window with a form of Recibos de sueldo, gone through: its main button is never off, and tapped too soon it says what
// is missing, puts the cursor there and sends nothing.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { isPhone } from "./isPhone";
import { payslipSteps } from "./payslipSteps";

const { openShown, button } = payslipSteps;
const main = (page: Page): Locator => page.getByRole("dialog").locator('[data-shortcut="window.main"]');

// With its boxes written wrong, if it has any: what it says. A search is no box of the form.
const goThrough = async (page: Page): Promise<void> => {
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await expect(main(page)).toBeEnabled();
  const boxes = dialog.locator("input[id]:not([readonly]), textarea[id]");
  const count = await boxes.count();
  for (let at = 0; at < count; at += 1) await boxes.nth(at).fill("★");
  await main(page).click();
  // Nothing to write in it: it saves and goes, before the next one opens.
  if (count === 0) return dialog.waitFor({ state: "hidden" });
  await expect(dialog.getByRole("status")).toHaveText(/^(Falta|Faltan|Revisá|Primero) .+\.$/);
  await expect(main(page)).toBeEnabled();
  await expect(dialog.locator(":focus")).toHaveAttribute("aria-invalid", "true");
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await dialog.waitFor({ state: "hidden" });
};

// Each «Actualizar», «Completar» and «Agregar» of a screen, one after the other.
const eachDatum = async (page: Page): Promise<void> => {
  const buttons = page.getByRole("button", { name: /^(Actualizar|Completar|Agregar)$/ });
  const count = await buttons.count();
  expect(count).toBeGreaterThan(3);
  for (let at = 0; at < count; at += 1) {
    await buttons.nth(at).click();
    await goThrough(page);
  }
};

test("RF-GE-14: the data of an employee", async ({ page }) => {
  test.setTimeout(90_000);
  await openShown(page, "/employee/bruno", { ready: "Sus datos" });
  for (const name of ["Cambiar el correo", "Dejó de trabajar"]) {
    await button(page, name);
    await goThrough(page);
  }
  await eachDatum(page);
});

test("RF-GE-14: the data of the business", async ({ page }) => {
  test.setTimeout(90_000);
  await openShown(page, "/business", { ready: "Cómo sale en el recibo" });
  await button(page, "Agregar otro");
  await goThrough(page);
  await eachDatum(page);
});

test("RF-GE-14: a new employee and a new pay scale", async ({ page }) => {
  await openShown(page, "/employees", { ready: "Ana Ejemplo" });
  await button(page, isPhone() ? "Agregar" : "Agregar un empleado");
  await goThrough(page);
  await openShown(page, "/pay-scale", { ready: "Vendedor A" });
  await button(page, "Cargar una nueva");
  await goThrough(page);
});

test("RF-GE-14: a receipt: an amount, a line, voiding it and issuing it", async ({ page }) => {
  await openShown(page, "/payslip/bruno-12", { ready: "Cobra en mano" });
  await button(page, "Actualizar");
  await goThrough(page);
  await page.getByText("Horas extra al 50 %", { exact: true }).click();
  await goThrough(page);
  await button(page, "Aprobar");
  await button(page, "Emitir");
  await main(page).click();
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText(
    "Falta el último depósito de aportes.",
  );
  await openShown(page, "/payslip/ana-12", { ready: "Cobra en mano" });
  await button(page, "Anular");
  await goThrough(page);
});

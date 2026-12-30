// CU-26 Recibos de sueldo (/payslips, /payslip/:id): the approved look of the receipts, from the draft to the voided one.
import { type Locator, type Page, test } from "@playwright/test";
import { isPhone } from "./isPhone";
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
  // RF-RS-73: in its row; it is saved once its «Deshacer» goes by.
  const far = page.getByRole("radiogroup", { name: "Hace viajes largos, como chofer o ayudante" });
  await far.getByRole("radio", { name: "Sí" }).click();
  await page.getByText("«Hace viajes largos, como chofer o ayudante»: Sí").waitFor({ state: "hidden" });
  await page.evaluate(() => history.pushState(null, "", "/payslip/bruno-12"));
  await page.evaluate(() => dispatchEvent(new PopStateEvent("popstate")));
  await page.getByText("Lo que pone el contador").waitFor();
  await shot(page, "payslips-amount-missing");
  await row(page, "Kilometraje");
  await shot(page, "payslips-amount");
});

test("December's yearly bonus", async ({ page }) => {
  await openShown(page, "/payslip/bruno-12", { ready: "Cobra en mano" });
  await row(page, "Aguinaldo");
  await write(page, "Importe del mes", "950.000");
  await shot(page, "payslips-bonus");
});

test("a report from a screen with salaries", async ({ page }) => {
  await openShown(page, "/payslips", { ready: "Ana Ejemplo" });
  await button(page, "Reportar un error o una mejora");
  await page.getByText(/^Esta pantalla muestra sueldos/).waitFor();
  await shot(page, "payslips-report");
});

// Its sheet is drawn by the browser, once its library has loaded.
const sheet = (page: Page): Locator => page.getByRole("img", { name: /^Recibo N\.º/ });
const openSheet = async (page: Page, id: string): Promise<void> => {
  await openShown(page, `/payslip/${id}`, { ready: "Cobra en mano" });
  await sheet(page).waitFor();
};

test("the list by state, and nothing found", async ({ page }) => {
  await openShown(page, "/payslips", { ready: "Ana Ejemplo" });
  await page.getByRole("radio", { name: /^Falta la firma/ }).click();
  await shot(page, "payslips-unsigned");
  await write(page, isPhone() ? "Buscá" : "Buscá por empleado o por mes", "zzz");
  await shot(page, "payslips-none-found");
});

test("issuing", async ({ page }) => {
  await openShown(page, "/payslip/bruno-12", { ready: "Cobra en mano" });
  await button(page, "Aprobar");
  await page.getByText("Recibo aprobado").waitFor({ state: "hidden" });
  await button(page, "Emitir");
  await shot(page, "payslips-issue");
  await page.getByLabel("Último depósito de aportes").click();
  await page.getByRole("button", { name: "Mes anterior" }).click();
  await page.locator('[data-day="2026-12-10"]').click();
  await page.getByLabel("De qué mes es ese depósito").waitFor();
  await shot(page, "payslips-issue-deposit");
});

for (const mode of ["light", "dark"] as const)
  test(`issued, ${mode}`, async ({ page }) => {
    await openShown(page, "/payslip/ana-12", { ready: "Cobra en mano", mode });
    await sheet(page).waitFor();
    await shot(page, "payslips-issued");
  });

test("issued, hidden", async ({ page }) => {
  await open(page, "/payslip/ana-12", { ready: "Cobra en mano" });
  await sheet(page).waitFor();
  await shot(page, "payslips-issued-hidden");
});

// RF-RS-74: over the whole window, covered and not. Drawn again at its size: a new picture.
test("issued, in full screen", async ({ page }) => {
  await openSheet(page, "ana-12");
  const small = await sheet(page).getAttribute("src");
  await button(page, "Pantalla completa");
  const first = page.getByRole("img", { name: /, hoja 1 de 2$/ });
  await page.waitForFunction(
    (src) => document.querySelector('[role="dialog"] img')?.getAttribute("src") !== src,
    small,
  );
  await first.evaluate((picture: HTMLImageElement) => picture.decode());
  await shot(page, "payslips-full");
  // With the keyboard: the mouse would leave the eye's tip.
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Ocultar los importes" }).press("Enter");
  await dialog.getByRole("button", { name: "Mostrar los importes" }).blur();
  await shot(page, "payslips-full-hidden");
});

// RF-RS-31 RF-RS-38 RF-RS-40: to whom, sent, and whom to tell when it is voided.
test("sent by mail", async ({ page }) => {
  await openSheet(page, "ana-12");
  await button(page, "Mandar por correo");
  await shot(page, "payslips-mail");
  await button(page, "Mandar");
  await page.getByText("Mandado el 04/01/2027").waitFor();
  await shot(page, "payslips-mailed");
  await button(page, "Anular");
  await shot(page, "payslips-void-mailed");
});

// RF-RS-67: nobody could open it yet.
test("a phone to link before sending", async ({ page }) => {
  await openShown(page, "/employee/carla", { ready: "Celular para ver sus recibos" });
  await shot(page, "payslips-employee-no-phone");
  await button(page, "Vincular su celular");
  await page.getByLabel("Código para vincular el celular").waitFor();
  await shot(page, "payslips-link-phone");
  await page.evaluate(() => document.dispatchEvent(new Event("mock-phone")));
  await page.getByText(/^Quedó vinculado el celular/).waitFor();
  await shot(page, "payslips-phone-linked");
});

test("signed, and voided", async ({ page }) => {
  await openSheet(page, "ana-12");
  await button(page, "Marcar firmado");
  await shot(page, "payslips-sign");
  await button(page, "Firmado");
  await page.getByText("Quedó firmado").waitFor({ state: "hidden" });
  await shot(page, "payslips-signed");
  await button(page, "Anular");
  await write(page, "Por qué", "La fecha de pago está mal");
  await shot(page, "payslips-void");
  await page.getByRole("dialog").getByRole("button", { name: "Anular", exact: true }).click();
  await page.getByText("Recibo anulado").waitFor({ state: "hidden" });
  await sheet(page).waitFor();
  await shot(page, "payslips-voided");
});

// CU-17 Sugerencias (/feedback): the approved look of the screen, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openFeedback = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/feedback", { mode, ready: "Pendientes" });

const openReport = (page: Page, start: string): Promise<void> =>
  page.getByRole("button", { name: new RegExp(`^${start}`) }).click();

const pickState = (page: Page, state: string): Promise<void> =>
  page.getByRole("radio", { name: new RegExp(`^${state}`) }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openFeedback(page, mode);
    await shot(page, "feedback-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openFeedback(page));

  test("capture", async ({ page }) => {
    if (isPhone()) await openReport(page, "Cobré con Mercado Pago");
    await page
      .getByRole("button", { name: /^Ver la captura/ })
      .first()
      .click();
    await page.getByRole("dialog", { name: /^Captura de/ }).waitFor();
    await shot(page, "feedback-capture");
  });

  test("page (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openReport(page, "Cobré con Mercado Pago");
    await shot(page, "feedback-page");
  });

  // RF-EM-05, RF-EM-06: edited, with its original, and two comments written here (the mocks have none).
  test("comments", async ({ page }) => {
    await openReport(page, "Ver el teléfono del cliente");
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await page.getByLabel("Qué te gustaría").fill("Ver el teléfono del cliente en su cuenta corriente.");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    for (const text of ["¿El fijo o el celular?", "El celular, para mandarle un mensaje."]) {
      await page.getByLabel("Escribí un comentario").fill(text);
      await page.getByRole("button", { name: "Comentar", exact: true }).click();
      await page.getByRole("listitem").filter({ hasText: text }).waitFor();
    }
    await page.getByRole("button", { name: "Ver el original" }).click();
    await shot(page, "feedback-comments");
  });

  test("edit", async ({ page }) => {
    await openReport(page, "Que en Inventario");
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await page.getByRole("dialog", { name: "Editar el reporte" }).waitFor();
    await shot(page, "feedback-edit");
  });

  // RF-EM-03: discarding asks first.
  test("discard", async ({ page }) => {
    if (isPhone()) await openReport(page, "Cobré con Mercado Pago");
    await page.getByRole("button", { name: "Descartar" }).click();
    await page.getByRole("dialog", { name: "¿Descartar el reporte?" }).waitFor();
    await shot(page, "feedback-discard");
  });

  test("done", async ({ page }) => {
    test.skip(isPhone());
    await pickState(page, "Hechos");
    await shot(page, "feedback-done");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openFeedback(page));

  test("empty after filtering", async ({ page }) => {
    await pickState(page, "Descartados");
    await page.getByRole("radio", { name: "Mejoras" }).click();
    await shot(page, "feedback-none");
  });

  // The open report on the side card: two captures share a row; none says so.
  test("two captures", async ({ page }) => {
    test.skip(isPhone());
    await openReport(page, "Que en Inventario");
    await shot(page, "feedback-two-captures");
  });

  test("no captures", async ({ page }) => {
    test.skip(isPhone());
    await openReport(page, "Ver el teléfono del cliente");
    await shot(page, "feedback-no-captures");
  });
});

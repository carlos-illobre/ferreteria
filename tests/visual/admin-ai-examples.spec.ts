// RF-GE-10 ADR-0052 Administración (/admin): the photos for the AI test, with `params.edit`, and their notice.
import { test } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

test.beforeEach(({ page }) => open(page, "/admin?aiExamples=ready", { ready: "Fotos para la prueba de IA" }));

test("photos for the AI test", async ({ page }) => {
  await shot(page, "admin-ai-examples");
});

test("photos for the AI test, open", async ({ page }) => {
  await page.getByRole("button", { name: "Revisar las fotos" }).click();
  await page.getByText("Remito 1", { exact: true }).click();
  await page.getByText("R 0001-00004521").waitFor();
  await shot(page, "admin-ai-examples-open");
  await page.getByRole("button", { name: "Borrar las fotos de ejemplo" }).click();
  await page.getByRole("dialog", { name: "¿Borrar las fotos de ejemplo?" }).waitFor();
  await shot(page, "admin-ai-examples-delete");
});

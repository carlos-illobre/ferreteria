// RF-GE-10 ADR-0052 Administración (/admin): the photos for the AI test, with `params.edit`, and their notice.
import { expect, test } from "@playwright/test";
import { centre } from "./centre";
import { open } from "./open";
import { shot } from "./shot";

test.beforeEach(({ page }) => open(page, "/admin?aiExamples=ready", { ready: "Fotos para la prueba de IA" }));

test("photos for the AI test", async ({ page }) => {
  await shot(page, "admin-ai-examples");
});

test("photos for the AI test, open", async ({ page }) => {
  await page.getByRole("button", { name: "Revisar las fotos" }).click();
  await page.getByText("Remito 1", { exact: true }).click();
  // Its photo may come after it opened, and push down what it says.
  const number = page.getByText("R 0001-00004521");
  await expect
    .poll(() => page.locator("details[open] img").evaluate((one: HTMLImageElement) => one.naturalWidth))
    .toBeGreaterThan(0);
  await centre(number);
  await shot(page, "admin-ai-examples-open");
  await page.getByRole("button", { name: "Borrar las fotos de ejemplo" }).click();
  await page.getByRole("dialog", { name: "¿Borrar las fotos de ejemplo?" }).waitFor();
  await shot(page, "admin-ai-examples-delete");
});

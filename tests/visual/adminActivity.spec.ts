// CU-21 (/admin): the part «Actividad» of Parámetros.
import { test, type Page } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

// RF-AU-15 RF-AU-16 (CU-21): how long the activity is kept; lowering the years says first from when it deletes; while
// it waits, the card and the notice on top say so (?audit=lowered).
const keeping = async (page: Page): Promise<void> =>
  page.getByRole("heading", { name: "Actividad", exact: true }).scrollIntoViewIfNeeded();

test("activity kept, lowering", async ({ page }) => {
  await open(page, "/admin", { ready: "Porcentajes de ganancia" });
  await keeping(page);
  await page.getByRole("button", { name: "Actualizar", exact: true }).click();
  await page.getByLabel("Se guarda", { exact: true }).fill("3");
  await page.getByLabel("Se guarda", { exact: true }).blur();
  await page.getByText("Se borrará la actividad").waitFor();
  await shot(page, "admin-activity-lowering");
});

test("activity kept, lowered", async ({ page }) => {
  await open(page, "/admin?audit=lowered", { ready: "Porcentajes de ganancia" });
  await keeping(page);
  await shot(page, "admin-activity-lowered");
});

// S4 UI-6, UI-7: someone changed the numbers since the card was shown: nothing is saved and it says so.
test("activity kept, changed meanwhile", async ({ page }) => {
  await open(page, "/admin?audit=stale", { ready: "Porcentajes de ganancia" });
  await keeping(page);
  await page.getByRole("button", { name: "Actualizar", exact: true }).click();
  await page.getByLabel("Se guarda", { exact: true }).fill("8");
  await page.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
  await page.getByText("Otra persona cambió cuánto se guarda la actividad", { exact: false }).waitFor();
  await shot(page, "admin-activity-stale");
});

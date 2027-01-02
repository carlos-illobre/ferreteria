// CU-21 (/audit): how long the activity is kept.
import { test } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

// RF-AU-15 RF-AU-16 (CU-21): how long the activity is kept; lowering the years says first from when it deletes; while
// it waits, the notice on top says so (?audit=lowered).
test("activity kept, lowering", async ({ page }) => {
  await open(page, "/audit", { ready: "Cuánto se guarda" });
  await page.getByRole("button", { name: "Cuánto se guarda" }).click();
  await page.getByLabel("Se guarda", { exact: true }).fill("3");
  await page.getByLabel("Se guarda", { exact: true }).blur();
  await page.getByText("Se borrará la actividad").waitFor();
  await shot(page, "activity-keeping-lowering");
});

test("activity kept, lowered", async ({ page }) => {
  await open(page, "/audit?audit=lowered", { ready: "Cuánto se guarda" });
  await shot(page, "activity-keeping-lowered");
});

// S4 UI-6, UI-7: someone changed the numbers since the window opened: nothing is saved and it says so.
test("activity kept, changed meanwhile", async ({ page }) => {
  await open(page, "/audit?audit=stale", { ready: "Cuánto se guarda" });
  await page.getByRole("button", { name: "Cuánto se guarda" }).click();
  await page.getByLabel("Se guarda", { exact: true }).fill("8");
  await page.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
  await page.getByText("Otra persona cambió cuánto se guarda la actividad", { exact: false }).waitFor();
  await shot(page, "activity-keeping-stale");
});

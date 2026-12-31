// CU-03 RF-LP-02 (/anomalies): «Descartar la planilla» asks first.
import { test } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

test("discarding a sheet", async ({ page }) => {
  await open(page, "/anomalies", { ready: "Llegó una planilla que no sabemos leer" });
  await page.getByText("Llegó una planilla que no sabemos leer").first().click();
  await page.getByRole("button", { name: "Descartar la planilla" }).click();
  await page.getByRole("dialog", { name: "¿Descartar la planilla?" }).waitFor();
  await shot(page, "anomalies-parser-discard");
});

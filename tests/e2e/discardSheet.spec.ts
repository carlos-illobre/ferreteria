// CU-03 RF-AN-02 RF-LP-02: «Descartar la planilla» deletes the file, so it asks first.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

test("RF-LP-02: descartar una planilla pregunta antes; «Volver» la deja", async ({ page }) => {
  // One per run, so that --repeat-each on the same database finds its own.
  const name = `Lista Tornillos del Sur ${test.info().repeatEachIndex + 1}.csv`;
  const buffer = Buffer.from(
    `Tornillos del Sur ${name}\nCódigo;Detalle;Importe\nTS-1;Tornillo 1/4 x 2;1.234,50\n`,
  );
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  const imported = page.waitForResponse((response) => response.url().endsWith("/api/lists/import"));
  await (await chooser).setFiles({ name, mimeType: "text/csv", buffer });
  await imported;
  // Once the AI said it can not read it.
  await expect(page.getByText("La planilla no tiene una tabla con códigos y precios.").first()).toBeVisible();
  await page.goto("/anomalies");
  await page.getByText(name).first().click();
  const discard = page.getByRole("complementary").getByRole("button", { name: "Descartar la planilla" });
  const ask = page.getByRole("dialog", { name: "¿Descartar la planilla?" });
  await discard.click();
  await ask.getByRole("button", { name: "Volver" }).click();
  await expect(ask).toHaveCount(0);
  await expect(discard).toBeVisible();

  const saved = page.waitForResponse(
    (response) => response.url().endsWith("/api/anomalies/resolve") && response.ok(),
    { timeout: 15_000 },
  );
  await discard.click();
  await ask.getByRole("button", { name: "Descartar la planilla" }).click();
  await saved;
  await page.goto("/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  await expect(page.getByText(name)).toHaveCount(0);
});

// ADR-0006, ADR-0036, RF-GE-02: the windows that come in files of their own, out of the first load, open without internet from
// the ones the service worker keeps; when they cannot come, the tap says so and what to do.
import { expect, test } from "@playwright/test";
import { offlineComputer } from "./offlineComputer";
import { signedIn } from "./signedIn";

test("RF-SC-10: en un corte y con la página recargada, «Escanear» y el reporte abren", async ({
  browser,
}) => {
  test.slow();
  const computer = await offlineComputer.open(browser);
  try {
    await offlineComputer.readyToCut(computer);
    const { context, page } = computer;
    await context.setOffline(true);
    await page.reload();
    await offlineComputer.sellsCable(page);
    await page.getByRole("button", { name: "Escanear" }).first().click();
    const scan = page.getByRole("dialog", { name: "Escanear" });
    await expect(scan).toBeVisible();
    await scan.getByRole("button", { name: "Cancelar" }).click();
    await expect(scan).toBeHidden();
    await page.getByRole("button", { name: "Reportar un error o una mejora" }).click();
    const report = page.getByRole("dialog", { name: "Reportar un error o una mejora" });
    await report.waitFor();
    await expect(report.locator("figure img")).toHaveCount(1);
  } finally {
    await computer.close();
  }
});

test("RF-GE-02: si la ventana no se puede traer, lo dice; con la página recargada, abre", async ({
  page,
}) => {
  const apart = "**/assets/ScanToFind-*.js";
  await page.route(apart, (route) => route.abort());
  const open = async (): Promise<void> => {
    await page.getByText("Lo que lleva").first().waitFor();
    await page.getByRole("button", { name: "Escanear" }).first().click();
  };
  await signedIn(page, "/sell");
  await open();
  await expect(page.getByText("No se pudo abrir. Si hay internet, recargá la página.")).toBeVisible();
  await page.unroute(apart);
  await page.reload();
  await open();
  await expect(page.getByRole("dialog", { name: "Escanear" })).toBeVisible();
});

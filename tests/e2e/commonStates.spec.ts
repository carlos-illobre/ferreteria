// RF-GE-01 to RF-GE-05, CU-18 «Errores y conexión» and «Versión nueva»: each common state on the real backend,
// reached by cutting the network with Playwright (Sugerencias is the screen used), with a capture of each one.
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const list = "**/api/feedback/feedback";
const saveState = "**/api/feedback/state";
const firstReport = /^Que en Inventario se pueda pasar/;
const secondReport = /^La planilla nueva se importó/;

const shot = (page: Page, name: string): Promise<Buffer> =>
  page.screenshot({ path: test.info().outputPath(`${name}.png`), animations: "disabled" });
// The frame's bands stay in the page, closed (Banner): shown is what is not aria-hidden.
const band = (page: Page, text: string): ReturnType<Page["locator"]> =>
  page.getByRole("status", { includeHidden: true }).filter({ hasText: text });
const openReport = async (page: Page, name: RegExp): Promise<void> => {
  await signedIn(page, "/feedback");
  await page.getByRole("button", { name }).click();
};

test("RF-GE-01: no se pudo cargar, con «Reintentar» que la carga; no sigue a la pantalla siguiente", async ({
  page,
}) => {
  await page.route(list, (route) => route.abort());
  await signedIn(page, "/feedback");
  await expect(page.getByText("No se pudo cargar")).toBeVisible();
  await shot(page, "no-se-pudo-cargar");

  await page.unroute(list);
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("button", { name: firstReport })).toBeVisible();
  await expect(page.getByText("No se pudo cargar")).toBeHidden();

  await page.route(list, (route) => route.abort());
  await page.reload();
  await expect(page.getByText("No se pudo cargar")).toBeVisible();
  await page.getByRole("button", { name: "Configuración" }).click();
  await expect(page.getByRole("heading", { name: "Configuración" })).toBeVisible();
  await expect(page.getByText("No se pudo cargar")).toBeHidden();
});

test("RF-GE-03: sin conexión, un aviso fijo arriba que dice cuando volvió", async ({ page, context }) => {
  await signedIn(page, "/feedback");
  await expect(page.getByRole("button", { name: firstReport })).toBeVisible();
  await context.setOffline(true);
  await expect(band(page, "Sin conexión.")).toHaveAttribute("aria-hidden", "false");
  await expect(page.getByRole("button", { name: firstReport })).toBeVisible();
  await shot(page, "sin-conexion");
  await context.setOffline(false);
  await expect(band(page, "Volvió la conexión.")).toHaveAttribute("aria-hidden", "false");
  await expect(band(page, "Volvió la conexión.")).toHaveAttribute("aria-hidden", "true");
});

test("RF-GE-04: el servidor no acepta la versión: «Hay una versión nueva» y «Actualizar» recarga", async ({
  page,
}) => {
  // ADR-0041 §3: a version older than the previous one gets 426.
  await page.route(list, (route) =>
    route.continue({ headers: { ...route.request().headers(), "x-api-version": "-1" } }),
  );
  await signedIn(page, "/feedback");
  await expect(band(page, "Hay una versión nueva.")).toHaveAttribute("aria-hidden", "false");
  await expect(page.getByText("No se pudo cargar")).toBeHidden();
  await shot(page, "version-nueva");

  await page.unroute(list);
  await page.getByRole("button", { name: "Actualizar" }).click();
  await expect(page.getByRole("button", { name: firstReport })).toBeVisible();
  await expect(band(page, "Hay una versión nueva.")).toHaveAttribute("aria-hidden", "true");
});

test("RF-GE-04: un guardado que el servidor no acepta por la versión muestra «Actualizar», no «Reintentar»", async ({
  page,
}) => {
  await openReport(page, firstReport);
  await page.route(saveState, (route) =>
    route.continue({ headers: { ...route.request().headers(), "x-api-version": "-1" } }),
  );
  await page.getByRole("button", { name: "Marcar hecho" }).click();
  await expect(band(page, "Hay una versión nueva.")).toHaveAttribute("aria-hidden", "false");
  await expect(page.getByText("No se pudo marcar el reporte como hecho")).toHaveCount(0);
  await shot(page, "version-nueva-al-guardar");

  await page.unroute(saveState);
  await page.getByRole("button", { name: "Actualizar" }).click();
  await expect(page.getByRole("button", { name: firstReport })).toBeVisible();
  await expect(band(page, "Hay una versión nueva.")).toHaveAttribute("aria-hidden", "true");
});

test("RF-GE-02: no se pudo guardar: lo cargado queda, con el aviso y «Reintentar»", async ({ page }) => {
  await openReport(page, firstReport);
  await page.route(saveState, (route) => route.abort());
  await page.getByRole("button", { name: "Marcar hecho" }).click();
  await expect(page.getByText("No se pudo marcar el reporte como hecho")).toBeVisible();
  await expect(page.getByRole("button", { name: firstReport })).toBeVisible();
  await shot(page, "no-se-pudo-guardar");

  await page.unroute(saveState);
  await page.getByRole("alert").getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Se marcó el reporte como hecho")).toBeVisible();
});

test("RF-GE-05: la acción con Deshacer que no se guardó deja un aviso que no se cierra solo, aun en otra pantalla", async ({
  page,
}) => {
  await openReport(page, secondReport);
  await page.route(saveState, (route) => route.abort());
  await page.getByRole("button", { name: "Descartar" }).click();
  // RF-EM-03: it asks first; «Volver» changes nothing.
  const ask = page.getByRole("dialog", { name: "¿Descartar el reporte?" });
  await ask.getByRole("button", { name: "Volver" }).click();
  await expect(ask).toHaveCount(0);
  await expect(page.getByText("Descartado", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Descartar" }).click();
  await ask.getByRole("button", { name: "Descartar" }).click();
  await expect(page.getByText("Descartado", { exact: true })).toBeVisible();
  // Cut on its way: nobody knows (S11 NEW-20).
  const notice = page.getByRole("alert").filter({
    hasText: "Guardar el estado del reporte. No sabemos si se guardó. Fijate antes de hacerlo de nuevo.",
  });
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("button", { name: "Cerrar" })).toHaveCount(0);

  await page.getByRole("button", { name: "Configuración" }).click();
  await expect(page.getByRole("heading", { name: "Configuración" })).toBeVisible();
  // Longer than any toast that closes by itself (5 s with «Deshacer»).
  await page.waitForTimeout(6000);
  await expect(notice).toBeVisible();
  await shot(page, "deshacer-no-se-guardo");

  await page.unroute(saveState);
  await notice.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Se guardó el estado del reporte")).toBeVisible();
});

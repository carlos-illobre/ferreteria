// CU-03 RF-AN-01 RF-AN-02 RF-VE-09: in Anomalías against the real backend, resolve one in one tap and mark another
// reviewed with a comment (sent once its «Deshacer» goes by; reviewed after reloading); amounts compared as money.
import { expect, test, type Page, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

// ADR-0027 §3: a resolution goes to the server once its «Deshacer» is gone (5 s).
const sent = (page: Page): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith("/api/anomalies/resolve") && response.ok(), {
    timeout: 10_000,
  });

test("RF-AN-02: resolver una anomalía con un toque", async ({ page }) => {
  await signedIn(page, "/anomalies");
  await page.getByText("El conteo no coincide").first().click();
  const side = page.getByRole("complementary");
  await expect(side.getByText("Faltan 2. Puede ser una venta que no se cargó o una rotura.")).toBeVisible();
  const isSent = sent(page);
  await side.getByRole("button", { name: "Quedarse con lo contado" }).click();
  await expect(page.getByText("«El conteo no coincide»: quedarse con lo contado")).toBeVisible();
  await isSent;
  await page.reload();
  await page.getByText("El conteo no coincide").first().click();
  await expect(side.getByText("Revisada hoy")).toBeVisible();
  await expect(side.getByText("Quedarse con lo contado")).toBeVisible();
});

test("RF-AN-02: marcar revisada con un comentario", async ({ page }) => {
  await signedIn(page, "/anomalies");
  await page.getByText("Precio manual muy por debajo del sugerido").first().click();
  const side = page.getByRole("complementary");
  await expect(side.getByRole("button", { name: "Marcar revisada" })).toBeDisabled();
  await side.getByPlaceholder(/^Por ejemplo/).fill("Precio acordado con un cliente de siempre");
  const isSent = sent(page);
  await side.getByRole("button", { name: "Marcar revisada" }).click();
  await isSent;
  await page.reload();
  await page.getByText("Precio manual muy por debajo del sugerido").first().click();
  await expect(side.getByText("Precio acordado con un cliente de siempre")).toBeVisible();
});

test("RF-VE-09 RF-AN-01: la diferencia de caja muestra lo esperado y lo contado como todo monto", async ({
  page,
}) => {
  await signedIn(page, "/anomalies");
  await page.getByText("Diferencia en el cierre de caja").first().click();
  const side = page.getByRole("complementary");
  await expect(side.getByText("$ 184.000", { exact: true })).toBeVisible();
  await expect(side.getByText("$ 182.000", { exact: true })).toBeVisible();
});

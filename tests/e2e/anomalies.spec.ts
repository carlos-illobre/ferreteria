// CU-03 RF-AN-01 RF-AN-02 RF-VE-09 RF-LP-02 RNF-31: in Anomalías against the real backend, resolve one in one tap and
// mark another reviewed with a comment (sent once its «Deshacer» goes by; reviewed after reloading); amounts compared
// as money; a sheet no parser reads, asked for on a server without the GitHub token, offers its sample to download.
import { readFile } from "node:fs/promises";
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
  // RF-GE-14: off, it says why.
  await expect(side.getByRole("button", { name: "Marcar revisada" })).toBeDisabled();
  const why = page.getByRole("tooltip").getByText("Primero escribí un comentario.");
  // The panel comes in with a movement, and a forced click waits for nothing: it would fall where the button was. Being over it waits.
  await side.getByRole("button", { name: "Marcar revisada" }).hover();
  await side.getByRole("button", { name: "Marcar revisada" }).click({ force: true });
  await expect(why).toBeVisible();
  // With the keyboard too, once the pointer has left it.
  await page.mouse.move(0, 0);
  await expect(why).toHaveCount(0);
  await side.getByRole("button", { name: "Marcar revisada" }).press("Enter");
  await expect(why).toBeVisible();
  // S5 SRV-1: the field stops at what the server takes, however much is typed.
  const comment = side.getByPlaceholder(/^Por ejemplo/);
  await expect(comment).toHaveAttribute("maxlength", "500");
  await comment.fill("Precio acordado con un cliente de siempre");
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

// An invented supplier's sheet that no parser reads, with its contact data.
const unknownSheet = {
  name: "Lista Bulonera Los Tilos.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(
    "Vendedor: Juana Pérez;Tel. 011 4567-8910;ventas@buloneralostilos.com.ar\nCódigo;Detalle;Importe\nBL-1;Bulón 1/4 x 2;1.234,50\n",
  ),
};

test("RNF-31 RF-LP-02: sin el pedido automático, bajar la muestra de la planilla", async ({ page }) => {
  await signedIn(page, "/lists");
  await page.getByText("Importaciones anteriores").waitFor();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  const imported = page.waitForResponse((response) => response.url().endsWith("/api/lists/import"));
  await (await chooser).setFiles(unknownSheet);
  await imported;
  // Once the AI said it can not read it.
  await expect(page.getByText("La planilla no tiene una tabla con códigos y precios.").first()).toBeVisible();
  await page.goto("/anomalies");
  await page.getByText("Lista Bulonera Los Tilos.csv").first().click();
  const side = page.getByRole("complementary");
  const ask = side.getByRole("button", { name: "Pedir el lector nuevo" });
  // RF-TE-24: it opens a public request, so its shortcut only takes the cursor there.
  await page.keyboard.press("Alt+p");
  await expect(ask).toBeFocused();
  await ask.click();
  await expect(side.getByText("El pedido automático no está configurado.")).toBeVisible();
  const download = page.waitForEvent("download");
  await side.getByRole("button", { name: "Bajar la muestra" }).click();
  const text = await readFile(await (await download).path(), "utf8");
  expect(text).toContain("src/backend/lists/recipe/recipeTypes.ts");
  expect(text).toContain('"Bulón 1/4 x 2"');
  for (const real of ["Los Tilos", "Juana", "4567-8910", "buloneralostilos", "1.234,50"])
    expect(text).not.toContain(real);
  await page.reload();
  await page.getByText("Lista Bulonera Los Tilos.csv").first().click();
  await expect(side.getByRole("button", { name: "Pedir el lector nuevo" })).toBeVisible();
});

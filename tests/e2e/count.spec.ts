// CU-11 RF-IN-04 RF-IN-05 RF-IN-02 RF-IN-10 RF-IN-13: «contar stock» in Inventario against the real backend: a
// suggested product counted for the first time, a counted one with a difference that goes to Anomalías, and
// after reloading the counts are there and the progress went up. RF-IN-06 RF-IN-08: the place and a write-off
// from Inventario are saved as Ficha de producto saves them.
import { expect, test, type Page, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

const DISC = "Disco de corte Norton 115 x 1 mm metal";
const CEMENT = "Cemento de contacto Fixnova 250 cc";
const TAPE = "Cinta aisladora 3M Temflex 1550 azul 20 m";

// ADR-0027 §3: a count goes to the server once its «Deshacer» is gone (5 s).
const sent = (page: Page): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith("/api/count/save") && response.ok(), {
    timeout: 10_000,
  });

const press = async (page: Page, keys: string): Promise<void> => {
  for (const key of keys) await page.getByRole("button", { name: key, exact: true }).click();
};

// RF-IN-10: how much of what is sold is counted. How it is worked out is countFigures.test.ts's: other tests may have sold
// before (one database for the whole run), so here it only has to go up.
const shown = async (page: Page): Promise<number> =>
  parseInt((await page.getByText(/^\d+%$/).textContent()) ?? "", 10);

// The number counts up from 0 when the screen opens: what it stops at.
const progress = async (page: Page): Promise<number> => {
  let last = -1;
  await expect(async () => {
    const before = last;
    last = await shown(page);
    expect(last).toBeGreaterThan(0);
    expect(last).toBe(before);
  }).toPass({ intervals: [400] });
  return last;
};

test("RF-IN-04: contar stock", async ({ page }) => {
  await signedIn(page, "/count");
  await page.getByText("Contados hoy").waitFor();
  // The seed's sales (Inventario's and today's of Ventas del día): it opens with the disc, the best seller not
  // counted yet (RF-IN-13), and the tape under it.
  const before = await progress(page);
  await expect(page.getByText(DISC, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: new RegExp(`^${TAPE}`) })).toBeVisible();
  await expect(page.getByText("Primer conteo: al guardar pasa a inventariado.")).toBeVisible();
  await press(page, "4");
  let isSent = sent(page);
  await page.getByRole("button", { name: "Guardar y seguir" }).click();
  await expect(page.getByText("Guardado: 4 un. · escaneá el próximo")).toBeVisible();
  await isSent;

  // RF-IN-05: the cement says 7; 9 counted is a difference.
  await page.getByPlaceholder("Buscá un producto para contarlo").fill("cemento");
  await page.getByRole("option", { name: new RegExp(`^${CEMENT}`) }).click();
  await press(page, "9");
  await expect(page.getByText("Había 7 según el sistema y contaste 9.")).toBeVisible();
  isSent = sent(page);
  await page.getByRole("button", { name: "Guardar y seguir" }).click();
  await expect(page.getByText("Guardado · quedó registrado en Anomalías")).toBeVisible();
  await isSent;

  await page.reload();
  await page.getByText("Contados hoy").waitFor();
  // The disc's sales are of a counted product now.
  expect(await progress(page)).toBeGreaterThan(before);
  // The disc is counted: the tape is the one to count now.
  await expect(page.getByText(TAPE, { exact: true })).toBeVisible();
  await expect(page.getByText("Primer conteo: al guardar pasa a inventariado.")).toBeVisible();
  // «Contados hoy»: both counts, with what was counted (the fixed clock gives them the same time).
  await expect(page.locator("body")).toContainText(`${CEMENT}12:009 un.`);
  await expect(page.locator("body")).toContainText(`${DISC}12:004 un.`);
});

test("RF-IN-06, RF-IN-08: desde Inventario, la ubicación queda guardada y la baja se manda", async ({
  page,
}) => {
  await signedIn(page, "/count");
  await page.getByText("Contados hoy").waitFor();
  await page.getByRole("button", { name: "Actualizar la ubicación y el mínimo" }).click();
  await page.getByLabel("Dónde está en el local").fill("Pasillo 7");
  const isPlaced = page.waitForResponse(
    (response) => response.url().endsWith("/api/product/place") && response.ok(),
  );
  await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await isPlaced;

  await page.getByRole("button", { name: "Dar de baja unidades" }).click();
  const isWrittenOff = page.waitForResponse(
    (response) => response.url().endsWith("/api/product/writeOff") && response.ok(),
    { timeout: 10_000 },
  );
  await page.getByRole("dialog").getByRole("button", { name: "Dar de baja" }).click();
  await expect(page.getByText(/^Se dio de baja 1 un\. · Rota/)).toBeVisible();
  await isWrittenOff;

  await page.reload();
  await expect(page.getByText("Pasillo 7")).toBeVisible();
});

// RF-PR-15 RF-PR-16 RF-LP-05: the VAT in Vender, of a list without it, of one that includes it and of a product at 10,5 %; the
// parameter «IVA» of Administración, and the price that changes with it.
import { gunzipSync, gzipSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import type { CatalogRow, FullCatalog } from "../../src/shared/catalog/types";
import { e2ePhoneToken } from "./e2eSession";
import { chooseMarkup } from "./markupSteps";
import { pressSection } from "./paramSections";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

// The catalog as if each product's list said other VAT terms, by its name.
const listsSay = async (page: Page, terms: [RegExp, Partial<CatalogRow>][]): Promise<void> => {
  await page.route("**/api/catalog/full", async (route) => {
    const response = await route.fetch();
    const full = JSON.parse(gunzipSync(await response.body()).toString()) as FullCatalog;
    const rows = full.rows.map((row) => ({ ...row, ...terms.find(([name]) => name.test(row.name))?.[1] }));
    const body = gzipSync(JSON.stringify({ ...full, rows }));
    const headers = { ...response.headers(), "content-length": String(body.byteLength) };
    await route.fulfill({ response, headers, body });
  });
};

const add = async (page: Page, typed: string, option: RegExp): Promise<void> => {
  await page.getByPlaceholder(/^Buscá un producto/).fill(typed);
  await page.getByRole("option", { name: option }).first().click();
};

const priceOf = (page: Page) => page.locator('[data-shortcut="sell.manualPrice"]');

const saveVat = async (page: Page, rate: string): Promise<void> => {
  await page.goto("/admin");
  await pressSection(page, "Precios");
  await page.getByLabel("IVA", { exact: true }).fill(rate);
  const isSaved = page.waitForResponse((answer) => answer.url().endsWith("/api/admin/params") && answer.ok());
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isSaved;
};

test("RF-PR-15: una lista sin IVA: el costo lo dice, y el total cuánto es, sin abrir nada; el ojo lo tapa", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await add(page, "cable", /Cable unipolar/);
  await chooseMarkup(page, 100);
  await expect(page.getByRole("columnheader", { name: "Precio por unidad" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Precio total" })).toBeVisible();
  // 890 less the 10 % of its last order, × 1,21; × 2 = 1.938,42; of it, × 21 / 121.
  await expect(page.getByText("Costo $ 969 con IVA")).toBeVisible();
  await expect(priceOf(page)).toHaveText("$ 1.938");
  await expect(page.getByText("IVA 21 % incluido: $ 336")).toBeVisible();
  await page.getByRole("button", { name: "Ocultar los importes" }).click();
  await expect(page.getByText("IVA ** % incluido: $ ****")).toBeVisible();
  await expect(priceOf(page)).toHaveText("$ 1.938");
});

test("RF-PR-15: una lista con IVA no lo suma, y lo dice; otra alícuota, en su propio renglón", async ({
  page,
}) => {
  await listsSay(page, [
    [/Cable unipolar/, { listIncludesVat: true }],
    [/Silicona/, { vatRate: 10.5 }],
  ]);
  await signedIn(page, "/sell");
  await add(page, "cable", /Cable unipolar/);
  await chooseMarkup(page, 100);
  await expect(page.getByText("Costo $ 801 con IVA")).toBeVisible();
  // 1.602 × 21 / 121.
  await expect(page.getByText("IVA 21 % incluido: $ 278")).toBeVisible();
  await page
    .getByRole("button", { name: /^Cable unipolar/ })
    .first()
    .click();
  await expect(page.getByText("IVA ya incluido en la lista (21 %)")).toBeVisible();
  await expect(page.getByText("Lista con IVA − desc. + 100 %")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).last().click();

  await add(page, "silicona", /Silicona/);
  await chooseMarkup(page, 100);
  // 3.136,60 less its 5 %, × 1,105; × 2 = 6.585,29; of it, × 10,5 / 110,5.
  await expect(page.getByText("Costo $ 3.293 con IVA")).toBeVisible();
  await expect(page.getByText("IVA 21 % incluido: $ 278")).toBeVisible();
  await expect(page.getByText("IVA 10,5 % incluido: $ 626")).toBeVisible();
});

test("RF-PR-16: cambiar el IVA cambia el precio en Vender, también en el celular que estaba abierto; el que dice la lista queda", async ({
  page,
  browser,
}) => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  await add(phone, "cable", /Cable unipolar/);
  await phone.getByText("Cable unipolar").first().click();
  await phone
    .getByRole("radio", { name: /^100\s?%$/ })
    .first()
    .click();
  await phone.getByRole("button", { name: "Cerrar" }).first().click();
  await expect(phone.getByText("Costo $ 969 con IVA")).toBeVisible();

  await signedIn(page, "/admin");
  await saveVat(page, "10,5");
  // Told by the server, without touching it: 801 × 1,105.
  await expect(phone.getByText("Costo $ 885 con IVA")).toBeVisible();
  await phone.context().close();

  await page.goto("/sell");
  await add(page, "cable", /Cable unipolar/);
  await chooseMarkup(page, 100);
  await expect(priceOf(page)).toHaveText("$ 1.770");
  await expect(page.getByText("IVA 10,5 % incluido: $ 168")).toBeVisible();
  await add(page, "silicona", /Silicona/);
  // IXNOVA's list says 21 % for each product.
  await expect(page.getByText("Costo $ 3.606 con IVA")).toBeVisible();

  // Back as it was, for the other tests.
  await saveVat(page, "21");
  await page.goto("/sell");
  await expect(page.getByText("Costo $ 969 con IVA")).toBeVisible();
});

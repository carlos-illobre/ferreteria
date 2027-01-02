// CU-07 CU-09 CU-10 RF-VE-18: a unit chosen on the product's page and added to the sale at once; what it brings corrected, with its stock; and the
// paper sales, with a price that looks like the one of the whole and their boxes whole.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { inLargeText } from "./largeTextMeasure";
import { phoneContext } from "./phoneContext";
import { asItWas, box, name, pick, post, question, row, unitButton } from "./saleUnitSteps";
import { signedIn } from "./signedIn";
import { atEveryZoom } from "./zooms";

test.describe.configure({ mode: "serial" });

const accept = (page: Page): Promise<void> => question(page).getByRole("button", { name: "Aceptar" }).click();

test.beforeEach(async ({ page }) => {
  await signedIn(page, "/sell");
  await asItWas(page);
});
test.afterEach(({ page }) => asItWas(page));

test("RF-VE-18: elegida en la ficha, «Agregar a la venta» suma 1 kg, y de vuelta 1 un.", async ({ page }) => {
  const { id } = await row(page);
  await page.goto("/catalog");
  await page.goto(`/product/${id}`);
  // Until the next screen asks for them, this one only has the rows of before.
  await page.route("**/api/catalog/changes*", (route) => route.abort());
  await pick(page, "Kilos");
  await box(page).fill("25");
  await accept(page);
  await expect(unitButton(page)).toHaveText("Kilos");
  await page.getByRole("button", { name: "Agregar a la venta" }).click();
  const quantity = page.locator('tbody [data-shortcut="sell.quantity"]');
  await expect(quantity).toHaveValue("1");
  await expect(unitButton(page)).toHaveText("Kilos");
  await pick(page, "Unidades");
  await page.getByRole("button", { name: "Volver a unidades" }).click();
  await expect(unitButton(page)).toHaveText("Unidades");
  await expect(quantity).toHaveValue("1");
});

test("RF-VE-18: 1 aceptado sin querer y después 25: pregunta qué cambió, con el stock de cada respuesta", async ({
  page,
}) => {
  await page.goto(`/product/${(await row(page)).id}`);
  await pick(page, "Kilos");
  await accept(page);
  await expect(unitButton(page)).toHaveText("Kilos");
  await pick(page, "Kilos");
  await box(page).fill("25");
  const answers = question(page).getByRole("radio");
  await expect(answers).toHaveText([/^Estaba mal cargado: 7 kg → 175 kg/, /el stock queda en 7 kg/]);
  await expect(question(page).getByRole("radio", { checked: true })).toHaveCount(0);
  await accept(page);
  await expect(
    question(page)
      .getByText(/^Falta decir qué cambió/)
      .first(),
  ).toBeVisible();
  await answers.first().click();
  await accept(page);
  await expect.poll(async () => (await row(page)).stock).toBe(175);
});

const sheetOf = async (page: Page): Promise<Locator> => {
  await page.goto("/sales");
  await page.getByRole("button", { name: "Cargar ventas en papel" }).click();
  return page.getByRole("dialog", { name: "Cargar ventas en papel" });
};
const pickIn = async (sheet: Locator, words: string, product: RegExp): Promise<void> => {
  await sheet.getByRole("combobox", { name: "Buscá el producto" }).first().fill(words);
  await sheet.getByRole("option", { name: product }).first().click();
};

test("RF-VE-18 RF-VE-05: 2 a precio de los 25 kg: lo dice, y con un toque salen 50 kg del stock", async ({
  page,
}) => {
  const { id } = await row(page);
  await post(page, "/api/product/unit", { productId: id, unit: "kg", content: 25 });
  const sheet = await sheetOf(page);
  await pickIn(sheet, "cemento", name);
  await sheet.getByLabel("Cantidad").fill("2");
  await sheet.getByLabel("Precio anotado por unidad").fill("6000");
  await expect(sheet.getByText("Parece el precio de los 25 kg")).toBeVisible();
  await sheet.getByRole("button", { name: /^Son 25 kg cada uno/ }).click();
  await expect(sheet.getByText("Parece el precio de los 25 kg")).toHaveCount(0);
  const saved = page.waitForResponse((answer) => answer.url().endsWith("/api/sales/paper") && answer.ok());
  await sheet.getByRole("button", { name: /^Guardar la venta/ }).click();
  await saved;
  expect((await row(page)).stock).toBe(125);
});

// «1000 m» and «12,5 m», whole.
const fits = async (sheet: Locator): Promise<void> => {
  const quantity = sheet.getByLabel("Cantidad");
  for (const text of ["1000", "12,5"]) {
    await quantity.fill(text);
    const cut = await quantity.evaluate((one: HTMLInputElement) => one.scrollWidth - one.clientWidth);
    expect(cut, text).toBeLessThanOrEqual(0);
    const outside = await quantity
      .locator("..")
      .evaluate(
        (group) =>
          Math.max(...[...group.children].map((one) => one.getBoundingClientRect().right)) -
          group.getBoundingClientRect().right,
      );
    expect(outside, text).toBeLessThanOrEqual(0);
  }
};

test("RF-VE-05 RF-CF-28: la cantidad y su unidad entran enteras: normal, con letra grande y en el celular", async ({
  browser,
  page,
}) => {
  const sheet = await sheetOf(page);
  await pickIn(sheet, "cable", /Cable unipolar/);
  await fits(sheet);
  await inLargeText(page);
  const large = await sheetOf(page);
  await pickIn(large, "cable", /Cable unipolar/);
  await atEveryZoom(page, () => fits(large));
  const context = await phoneContext(browser);
  const phone = await context.newPage();
  await signedIn(phone, "/sales", e2ePhoneToken);
  const onPhone = await sheetOf(phone);
  await pickIn(onPhone, "cable", /Cable unipolar/);
  await fits(onPhone);
  await context.close();
});

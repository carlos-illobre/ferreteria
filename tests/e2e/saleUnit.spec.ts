// CU-09 CU-07 RF-VE-18 RF-VE-07: a product its supplier sells by the tin, sold by the kilo: chosen in Vender, on the computer and on the phone, with what it
// brings asked once; 0,3 kg charged and out of the stock; and back to units from its page, with «Deshacer».
import { expect, type Locator, type Page, test } from "@playwright/test";
import { chargeSale } from "./confirmCharge";
import { add } from "./chargeSteps";
import { e2eCarefulToken, e2ePhoneToken } from "./e2eSession";
import { chooseMarkup } from "./markupSteps";
import { phoneContext } from "./phoneContext";
import { asItWas, box, name, pick, question, row, unitButton } from "./saleUnitSteps";
import { signedIn } from "./signedIn";

test.describe.configure({ mode: "serial" });

const quantity = (page: Page): Locator => page.locator('tbody [data-shortcut="sell.quantity"]');
const price = (page: Page): Locator => page.locator('tbody [data-shortcut="sell.manualPrice"]');
const pesos = async (shown: Locator): Promise<number> => Number((await shown.innerText()).replace(/\D/g, ""));

test.beforeEach(async ({ page }) => {
  await signedIn(page, "/sell");
  await asItWas(page);
  await page.reload();
});
test.afterEach(({ page }) => asItWas(page));

test("RF-VE-18: en la computadora, por kilo: 25, el precio, 0,3 kg, cobrar y el stock; y volver a unidades", async ({
  page,
}) => {
  await add(page, "cemento", name);
  await chooseMarkup(page, 100);
  await expect(quantity(page)).toHaveValue("1");
  const whole = await pesos(price(page));
  await pick(page, "Kilos");
  await expect(box(page)).toHaveValue("1");
  await expect(box(page)).toBeFocused();
  // What there is, is selected: what is typed takes its place.
  await page.keyboard.type("0");
  await question(page).getByRole("button", { name: "Aceptar" }).click();
  await expect(question(page).getByText(/^Escribí un número mayor que cero/)).toBeVisible();
  await box(page).fill("25");
  await expect(question(page).getByText("$ 2.815 ÷ 25 kg = $ 113 por kilo")).toBeVisible();
  await expect(question(page).getByText("7 un. → 175 kg")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(unitButton(page)).toHaveText("Kilos");
  expect(Math.abs((await pesos(price(page))) * 25 - whole)).toBeLessThan(25);
  await expect(quantity(page)).toHaveValue("1");
  await quantity(page).fill("0,3");
  await quantity(page).press("Enter");
  await expect(quantity(page)).toHaveValue("0,3");
  await chargeSale(page);
  await expect(page.getByText(/^Cobrado ·/)).toBeVisible();
  await expect.poll(async () => (await row(page)).stock, { timeout: 15_000 }).toBe(174.7);

  // Its page: back to units changes the stock counted, so it asks; «Deshacer» brings the kilos.
  await page.goto(`/product/${(await row(page)).id}`);
  await expect(page.getByText("÷ 25 kg", { exact: true })).toBeVisible();
  await expect(page.getByText("Precio por kilo")).toBeVisible();
  await pick(page, "Unidades");
  const back = page.getByRole("dialog", { name: "¿Volver a venderlo por unidad?" });
  await expect(back.getByText("174,7 kg → 6,988 un.")).toBeVisible();
  await back.getByRole("button", { name: "Volver a unidades" }).click();
  await expect(unitButton(page)).toHaveText("Unidades");
  expect(await row(page)).toMatchObject({ unit: null, stock: 6.988 });
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(unitButton(page)).toHaveText("Kilos");
  expect(await row(page)).toMatchObject({ unit: "kg", stock: 174.7 });
});

test("RF-VE-18: en el celular, desde la hoja del renglón; otra pantalla abierta sigue vendiendo lo mismo", async ({
  browser,
  page,
}) => {
  await add(page, "cemento", name);
  await chooseMarkup(page, 100);
  const total = await page.getByRole("button", { name: /^Cobrar \$ [1-9]/ }).innerText();

  const context = await phoneContext(browser);
  const phone = await context.newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  await phone.getByPlaceholder("Buscá un producto").fill("cemento");
  await phone.getByRole("option", { name }).first().click();
  await phone.getByText(name).first().click();
  await pick(phone, "Litros");
  await box(phone).fill("0,25");
  await expect(question(phone).getByText("$ 2.815 ÷ 0,25 l = $ 11.261 por litro")).toBeVisible();
  await question(phone).getByRole("button", { name: "Aceptar" }).click();
  await expect(unitButton(phone)).toHaveText("Litros");
  await expect(phone.getByText("÷ 0,25 l", { exact: true })).toBeVisible();

  // The computer had one tin in its sale: a quarter of a litre, for the same.
  await expect(unitButton(page)).toHaveText("Litros");
  await expect(quantity(page)).toHaveValue("0,25");
  await expect(page.getByText(/1 un\. → 0,25 l/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Cobrar \$ [1-9]/ })).toHaveText(total);
  await context.close();
});

test("RF-US-22: la unidad que da la lista se ve, sin botón", async ({ page }) => {
  await add(page, "cable", /Cable unipolar/);
  await expect(page.locator("tbody").getByText("Metros")).toBeVisible();
  await expect(unitButton(page)).toHaveCount(0);
});

test("RF-US-22: sin «Cambiar productos» se ve la unidad, sin botón", async ({ page }) => {
  await page.context().clearCookies();
  await signedIn(page, "/sell", e2eCarefulToken);
  await add(page, "cemento", name);
  await expect(page.locator("tbody").getByText("Unidades")).toBeVisible();
  await expect(unitButton(page)).toHaveCount(0);
  await page.context().clearCookies();
  await signedIn(page, "/sell");
});

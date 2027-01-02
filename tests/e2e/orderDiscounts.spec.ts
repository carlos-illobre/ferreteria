// CU-12 RF-CO-05: an order with several discounts one over another, from the computer and from the phone, against the real
// server: typed by hand, seen step by step, a product with its own, sent with them; and what is not understood is not
// saved.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { e2ePhoneToken, e2eToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const orderBox = (page: Page): Locator => page.getByLabel("Descuento del pedido", { exact: true });
const lineBox = (page: Page, product: string): Locator =>
  page.getByRole("row").filter({ hasText: product }).getByLabel("Descuento", { exact: true });
const saved = (page: Page, action = /(draft|discounts)$/): Promise<unknown> =>
  page.waitForResponse(
    (answer) => /\/api\/orders\//.test(answer.url()) && action.test(answer.url()) && answer.ok(),
  );

// A draft to the supplier, with a product or two.
const draftTo = async (page: Page, supplier: string, products: string[]): Promise<void> => {
  await page.getByRole("button", { name: "Hacer un pedido" }).first().click();
  await page.getByRole("option", { name: new RegExp(`^${supplier}`) }).click();
  const finder = page.getByPlaceholder(`Sumá un producto de ${supplier}`);
  for (const product of products) {
    await finder.fill(product);
    const kept = saved(page);
    await page.getByRole("option").first().click();
    await kept;
  }
};

// The silicone's price, in Productos.
const formulaSays = async (page: Page, step: string): Promise<void> => {
  await page.goto("/catalog");
  await page.getByPlaceholder("Buscá por nombre, marca o código").fill("silicona");
  await page.locator("tbody [data-mark-main]").first().click();
  await expect(page.getByText(step).first()).toBeVisible();
};

const type = async (page: Page, box: Locator, text: string): Promise<void> => {
  await box.click();
  const kept = saved(page);
  await page.keyboard.type(text);
  await page.keyboard.press("Enter");
  await kept;
};

test("RF-CO-05: 10+5+3 en la computadora, con un producto con el suyo", async ({ page }) => {
  await signedIn(page, "/orders", e2eToken);
  await draftTo(page, "IXNOVA", ["cemento", "silicona"]);
  await expect(page.getByText("El del último pedido: revisalo")).toBeVisible();
  // What there is, is selected: what is typed takes its place.
  await type(page, orderBox(page), "10+5+3");
  await expect(orderBox(page)).toHaveValue("10+5+3");
  await expect(orderBox(page)).toHaveAccessibleDescription("10, 5 y 3. Descuento real 17,07 por ciento");
  await expect(page.getByText("Descuento real 17,07 %", { exact: true })).toBeVisible();
  await expect(page.getByText("El del último pedido: revisalo")).toBeHidden();

  // What is not understood is not saved, says why, and the order is not sent like that.
  await orderBox(page).fill("-10 -5 +21");
  await page.keyboard.press("Enter");
  await expect(page.getByText("El IVA se suma solo al final.")).toBeVisible();
  await expect(page.getByText("Total sin IVA")).toBeVisible();
  await expect(page.getByRole("button", { name: "Marcar como enviado" })).toHaveAccessibleDescription(
    "Hay un descuento que no se entiende.",
  );
  await page.getByRole("button", { name: "Sacar el descuento de 3 %" }).click();
  await expect(orderBox(page)).toHaveValue("10+5");
  await type(page, orderBox(page), "+3");

  // The product's own starts with the order's, and stays when that one changes.
  await type(page, lineBox(page, "Silicona"), "+2");
  await expect(lineBox(page, "Silicona")).toHaveValue("10+5+3+2");
  await expect(page.getByText("18,72 % · propio")).toBeVisible();
  await type(page, orderBox(page), "12,5");
  await expect(lineBox(page, "Cemento")).toHaveValue("12,5");
  await page.reload();
  await expect(lineBox(page, "Silicona")).toHaveValue("10+5+3+2");

  // Left empty, the order's again.
  await type(page, orderBox(page), "10 5 3");
  const kept = saved(page);
  await lineBox(page, "Silicona").fill("");
  await page.keyboard.press("Enter");
  await kept;
  await expect(page.getByText("propio", { exact: false })).toHaveCount(0);

  const sent = saved(page, /send$/);
  await page.getByRole("button", { name: "Marcar como enviado" }).click();
  await sent;
  await expect(page.getByText("10+5+3 %").first()).toBeVisible();

  // RF-PR-08: the formula says each of them.
  const order = page.url();
  await formulaSays(page, "− 17,07 % del último pedido (10+5+3)");

  // Once sent they are corrected on purpose, and the price follows.
  await page.goto(order);
  await expect(orderBox(page)).toBeHidden();
  await page.getByRole("button", { name: "Corregir" }).click();
  await type(page, orderBox(page), "10+5");
  await expect(page.getByText("Se corrigió el descuento")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(orderBox(page)).toBeHidden();
  await formulaSays(page, "− 14,5 % del último pedido (10+5)");

  // As its order before this one had it, for the prices other tests read.
  await page.goto(order);
  await page.getByRole("button", { name: "Corregir" }).click();
  await type(page, orderBox(page), "5");
  await page.getByRole("button", { name: "Listo" }).click();
  await formulaSays(page, "− 5 % del último pedido");
});

test("RF-CO-05 RNF-06: desde el celular, tocando el descuento", async ({ browser }) => {
  const context = await phoneContext(browser);
  const page = await context.newPage();
  await signedIn(page, "/orders", e2ePhoneToken);
  await draftTo(page, "3GE", ["cable"]);
  await page.getByRole("button", { name: /^Cambiar el descuento/ }).click();
  const sheet = page.getByRole("dialog", { name: "Descuento del pedido" });
  for (const next of ["5", "3"]) {
    await sheet.getByRole("button", { name: "Sumar otro" }).click();
    await page.keyboard.type(next);
  }
  const kept = saved(page);
  await sheet.getByRole("button", { name: "Cerrar" }).last().click();
  await kept;
  await expect(page.getByRole("button", { name: /^Cambiar el descuento/ })).toHaveText("10+5+3 %");

  await page.getByRole("button", { name: /^Cable/ }).click();
  const line = page.getByRole("dialog", { name: "Renglón" });
  await type(page, line.getByLabel("Descuento de este renglón", { exact: true }), "+2");
  await expect(line.getByText("18,72 % · propio")).toBeVisible();
  await line.getByRole("button", { name: "Usar el del pedido" }).click();
  await expect(line.getByText("17,07 %", { exact: true })).toBeVisible();
  await context.close();
});

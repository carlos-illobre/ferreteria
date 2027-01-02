// RF-VE-19 RF-VE-20 RF-RE-06: two people sell on the same day, each on their own computer: Ventas del día says who sold each
// sale and shows the ones of one person with their total, on the computer and on the phone, and Reportes, what each sold.
import { expect, test, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { button, done, sale } from "./chargeSteps";
import { chargeSale } from "./confirmCharge";
import { e2eAnaPhoneToken, e2eAnaToken, e2eBetoToken, e2eToken } from "./e2eSession";
import { expectReadable, inLargeText } from "./largeTextMeasure";
import { expectReachable } from "./largeTextReach";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";
import { atEveryZoom } from "./zooms";

const [ana, beto] = ["Ana Prueba", "Beto Prueba"];

// What they charged, in pesos.
const sells = async (page: Page, token: string): Promise<number> => {
  await sale(page, token);
  const text = await button(page).innerText();
  const charged = page.waitForResponse((answer) => answer.url().endsWith("/api/sell/charge") && answer.ok());
  await chargeSale(page);
  await expect(done(page)).toBeVisible();
  await charged;
  return Number(/\$\s([\d.]+)/.exec(text)?.[1]?.replaceAll(".", ""));
};

const pesos = (amount: number): RegExp =>
  new RegExp(`\\$\\s*${amount.toLocaleString("es-AR").replaceAll(".", "\\.")}$`);

// The ones a person sold, whatever other tests sold that day.
const soldBy = (page: Page, name: string): Promise<number> =>
  page.evaluate(async (who) => {
    const { day } = (await (await fetch("/api/sales/sales")).json()) as {
      day: { sales: { total: number; seller: { name: string } | null }[] };
    };
    return day.sales.filter(({ seller }) => seller?.name === who).reduce((sum, { total }) => sum + total, 0);
  }, name);

const choose = async (page: Page, from: string, to: string): Promise<void> => {
  await page.getByRole("button", { name: "Quién vendió" }).click();
  await page
    .getByRole("option", { name: to })
    .or(page.getByRole("menuitem", { name: to }))
    .click();
  await expect(page.getByRole("button", { name: "Quién vendió" })).not.toHaveText(from);
};

test.describe.configure({ mode: "serial" });

test("RF-VE-19 RF-VE-20: en la compu, quién vendió cada venta y lo que vendió cada uno", async ({
  page,
  context,
}) => {
  const first = await sells(page, e2eAnaToken);
  await context.clearCookies();
  const second = await sells(page, e2eBetoToken);
  expect(Math.min(first, second)).toBeGreaterThan(0);
  await page.goto("/sales");
  const rows = page.locator("tbody tr");
  await expect(rows.filter({ hasText: ana }).first()).toBeVisible();
  const box = page.locator("aside").getByText("Tendría que haber").locator("..");
  const cash = await box.innerText();
  await choose(page, "Todos los vendedores", beto);
  await expect(rows.filter({ hasText: ana })).toHaveCount(0);
  await expect(rows.filter({ hasNotText: beto })).toHaveCount(0);
  // The day's first number, over the list.
  await expect(page.getByText(`Vendió ${beto}`).first().locator("../..")).toHaveText(
    pesos(await soldBy(page, beto)),
  );
  // The cash register stays everybody's.
  expect(await box.innerText()).toBe(cash);
  await rows.first().click();
  await expect(page.getByRole("dialog").getByText(`Vendió ${beto}`)).toBeVisible();
});

test("RF-CF-28 RF-VE-20: con letra grande y con cada zoom, «Todos los vendedores» entero", async ({
  page,
}) => {
  await inLargeText(page);
  await signedIn(page, "/sales", e2eAnaToken);
  await expect(page.getByRole("button", { name: "Quién vendió" })).toHaveText("Todos los vendedores");
  await atEveryZoom(page, async () => {
    await expectReadable(page);
    await expectReachable(page);
  });
});

test("RF-VE-19 RF-VE-20: en el celular", async ({ browser }) => {
  const context = await phoneContext(browser);
  const page = await context.newPage();
  await signedIn(page, "/sales", e2eAnaPhoneToken);
  const mine = page.getByRole("button").filter({ hasText: `· ${ana}` });
  const theirs = page.getByRole("button").filter({ hasText: `· ${beto}` });
  await expect(theirs.first()).toBeVisible();
  await choose(page, "Todos los vendedores", ana);
  await expect(theirs).toHaveCount(0);
  await expect(mine.first()).toBeVisible();
  await expect(page.getByText(`Vendió ${ana}`).locator("..")).toContainText(
    (await soldBy(page, ana)).toLocaleString("es-AR"),
  );
  await mine.first().click();
  await expect(page.getByRole("dialog").getByText(`Vendió ${ana}`)).toBeVisible();
  await context.close();
});

test("RF-VE-19: una venta en papel dice quién la cargó, no quién vendió", async ({ page }) => {
  await signedIn(page, "/sales", e2eAnaToken);
  // A day of its own.
  const day = "2026-12-11";
  const line = { productId: "00000000-0000-7000-8000-000000000107", quantity: 1, price: 1000 };
  const noted = { lines: [line], paymentMethod: "cash", invoiceType: "B", customerId: null };
  const answer = await page.request.post("/api/sales/paper", {
    data: { day, sales: [noted], reading: null },
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(test.info().project.use.baseURL),
    },
  });
  expect(answer.status()).toBe(200);
  await page.goto(`/sales?day=${day}`);
  await page.locator("tbody tr").filter({ hasText: "En papel" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(`Cargó ${ana}`)).toBeVisible();
  await expect(dialog.getByText(/^Vendió/)).toHaveCount(0);
});

test("RF-RE-06: en Reportes, lo que vendió cada uno", async ({ page }) => {
  await signedIn(page, "/reports", e2eToken);
  await page.getByRole("radio", { name: "Día" }).click();
  await page.getByRole("radio", { name: "El negocio" }).click();
  await expect(page.getByText("Por quién vendió")).toBeVisible();
  const own = page.getByText(beto, { exact: true }).locator("../..");
  await expect(own).toContainText((await soldBy(page, beto)).toLocaleString("es-AR"));
  await expect(own).toContainText(/1 venta|ventas · promedio/);
  await expect(own).toContainText("ganancia $");
});

// CU-09 CU-10 RF-VE-13 RF-VE-09: nobody opened today's cash register nor closed the one of two days ago (db/seed/sales.ts): the first sale does
// both. Another test may have sold before: what is looked at here holds either way.
import { expect, test, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { phoneContext } from "./phoneContext";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";

// As Vender sends it, at a price by hand, so no product keeps a markup other tests need to be missing; of the cable, whose stock none looks at.
const sell = async (page: Page): Promise<void> => {
  const line = { productId: "00000000-0000-7000-8000-000000000107", quantity: 1, markup: null };
  const response = await page.request.post("/api/sell/charge", {
    data: {
      lines: [{ ...line, manualPrice: 8000, unitPrice: 8000, supplierDiscount: null }],
      ...{ paymentMethod: "cash", invoiceType: "B", customerId: null },
    },
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(test.info().project.use.baseURL),
    },
  });
  expect(response.status()).toBe(200);
};

const openedAlone = (page: Page) => page.getByText(/Se abrió sola con la primera venta · \d\d:\d\d/);

test("RF-VE-13: a screen of the day that was open sees the sale and how the cash register opened", async ({
  page,
}) => {
  await signedIn(page, "/sales");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  await sell(page);
  // Without reloading.
  await expect(rows).toHaveCount(before + 1);
  await expect(openedAlone(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar la caja" })).toBeEnabled();
});

test("RF-VE-13: on the phone it says so too, and its change is corrected", async ({ page, browser }) => {
  await signedIn(page, "/sales");
  await sell(page);
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/sales", e2ePhoneToken);
  await expect(openedAlone(phone)).toBeVisible();
  await phone.getByRole("button", { name: "Corregir el cambio" }).click();
  const window = phone.getByRole("dialog", { name: "Corregir el cambio" });
  await window.getByRole("textbox", { name: "Cambio en el cajón" }).fill("12500");
  await window.getByRole("button", { name: "Guardar el cambio" }).click();
  await expect(window).toHaveCount(0);
  await phone.reload();
  await expect(phone.getByText(/caja abierta · cambio \$\s12\.500/)).toBeVisible();
  await phone.context().close();
});

test("RF-VE-09 RF-AN-01: the day left open closed by itself, uncounted; from its anomaly it is counted", async ({
  page,
}) => {
  await signedIn(page, "/sales");
  await sell(page);
  await page.goto("/anomalies");
  const item = page.getByText("La caja se cerró sola, sin contar").first();
  await item.click();
  const side = page.getByRole("complementary");
  await expect(side.getByText(/Con la última venta · lun.14\/12.12:00/)).toBeVisible();
  await side.getByRole("button", { name: "Ver la venta que la cerró" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByText(/8\.000/)
      .first(),
  ).toBeVisible();
  await page.goBack();
  await item.click();
  await side.getByRole("button", { name: "Ir a contarla" }).click();
  await expect(page.getByText(/^Cerrada sola con la última venta · lun.12:00, sin contar/)).toBeVisible();
  await expect(page.getByText(/Todo coincidió|falta(n|ron)/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Contar y cerrar la caja" }).click();
  const closing = page.getByRole("dialog");
  await closing.getByRole("textbox", { name: "Contado en Efectivo" }).fill("22578");
  await closing.getByRole("button", { name: "Cerrar la caja" }).click();
  await expect(page.getByText(/^Cerrada a las 12:00/)).toBeVisible();
  await page.goto("/anomalies");
  await page.getByText("La caja se cerró sola, sin contar").first().click();
  await expect(side.getByText("Se cerró sola", { exact: true })).toBeVisible();
});

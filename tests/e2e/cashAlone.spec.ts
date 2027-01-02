// CU-09 CU-10 RF-VE-13 RF-VE-09: nobody opened today's cash register nor closed the one of two days ago (db/seed/sales.ts): the first sale does
// both. Another test may have sold before: what is looked at here holds either way.
import { expect, test, type Page } from "@playwright/test";
import { chargeSale } from "./confirmCharge";
import { chooseMarkup } from "./markupSteps";
import { phoneContext } from "./phoneContext";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const sell = async (page: Page): Promise<void> => {
  await signedIn(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("silicona acetica");
  await page.getByRole("option", { name: /Silicona acética/ }).click();
  await chooseMarkup(page, 100);
  const charged = page.waitForResponse((response) => response.url().endsWith("/api/sell/charge"));
  await chargeSale(page);
  expect((await charged).ok()).toBe(true);
};

const openedAlone = (page: Page) => page.getByText(/Se abrió sola con la primera venta · \d\d:\d\d/);

test("RF-VE-13: a screen of the day that was open sees the sale and how the cash register opened", async ({
  page,
  context,
}) => {
  await signedIn(page, "/sales");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  await sell(await context.newPage());
  // Without reloading.
  await expect(rows).toHaveCount(before + 1);
  await expect(openedAlone(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar la caja" })).toBeEnabled();
});

test("RF-VE-13: on the phone it says so too, and its change is corrected", async ({ page, browser }) => {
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
  await sell(page);
  await page.goto("/anomalies");
  const item = page.getByText("La caja se cerró sola, sin contar").first();
  await item.click();
  const side = page.getByRole("complementary");
  await expect(side.getByText("Sin ventas · lun 14/12 · 08:30")).toBeVisible();
  await side.getByRole("button", { name: "Ver la venta que la cerró" }).click();
  await expect(
    page
      .getByRole("dialog")
      .getByText(/Silicona|silicona/)
      .first(),
  ).toBeVisible();
  await page.goBack();
  await item.click();
  await side.getByRole("button", { name: "Ir a contarla" }).click();
  await expect(page.getByText(/^Cerrada sola sin ventas · lun 08:30, sin contar/)).toBeVisible();
  await expect(page.getByText(/Todo coincidió|falta(n|ron)/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Contar y cerrar la caja" }).click();
  const closing = page.getByRole("dialog");
  await closing.getByRole("textbox", { name: "Contado en Efectivo" }).fill("20000");
  await closing.getByRole("button", { name: "Cerrar la caja" }).click();
  await expect(page.getByText(/^Cerrada a las 12:00\. Todo coincidió/)).toBeVisible();
  await page.goto("/anomalies");
  await page.getByText("La caja se cerró sola, sin contar").first().click();
  await expect(side.getByText("Se cerró sola", { exact: true })).toBeVisible();
});

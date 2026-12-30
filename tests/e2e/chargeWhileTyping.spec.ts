// CU-09 RF-VE-15, RF-VE-07, RF-TE-14: the window that comes back while somebody types, and what is typed in a quantity, by a
// person or by a barcode reader.
import { expect, test } from "@playwright/test";
import { add, button, done, finder, lines, sale } from "./chargeSteps";
import { chargeWindow, confirmCharge } from "./confirmCharge";
import { scan, watchScans } from "./scanTyped";

test("the prices took long and the sale changed: words being typed and their Enter do not say yes to it", async ({
  page,
}) => {
  await sale(page);
  let go = (): void => undefined;
  const wait = new Promise<void>((r) => (go = r));
  await page.route(
    "**/api/sell/checkPrices",
    async (route) => {
      await wait;
      await route.continue();
    },
    { times: 1 },
  );
  await button(page).click();
  await confirmCharge(page);
  await expect(chargeWindow(page)).toHaveCount(0);
  await add(page, "cable", /Cable unipolar/);
  await page.getByPlaceholder(finder).focus();
  await page.keyboard.type("nor", { delay: 60 });
  go();
  await expect(chargeWindow(page)).toBeVisible();
  await page.keyboard.type("ton 115", { delay: 150 });
  await page.waitForTimeout(150);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
  expect(await done(page).count()).toBe(0);
  // It says why it came back, starts on «Volver», and what was being written goes on in the search box.
  await expect(chargeWindow(page).getByRole("heading")).toHaveText(/^¿Cobrar \$ .+\? La venta cambió$/);
  await expect(chargeWindow(page).locator("[data-marked]")).toHaveText("Volver");
  await page.keyboard.press("Enter");
  await expect(chargeWindow(page)).toHaveCount(0);
  await expect(page.getByPlaceholder(finder)).toBeFocused();
  await expect(page.getByPlaceholder(finder)).toHaveValue("norton 115");
  expect(await done(page).count()).toBe(0);
});

test("a reader with the cursor in the quantity does not change it", async ({ page }) => {
  await watchScans(page);
  await sale(page);
  const quantity = lines(page).first().getByRole("textbox");
  await lines(page).first().getByText("Cable unipolar").first().click();
  const box = page.getByRole("dialog", { name: "Producto" }).getByRole("textbox", { name: "Cantidad" });
  await box.focus();
  const was = await quantity.inputValue();
  await scan(page, "7791234567890");
  await page.waitForTimeout(500);
  await expect(quantity).toHaveValue(was);
  await expect(box).toHaveValue(was);
  // A code of the catalog adds its product.
  const count = await lines(page).count();
  await scan(page, "7798234563857");
  await expect(lines(page)).toHaveCount(count + 1);
  await expect(box).toHaveValue(was);
});

test("a quantity counts once written: on leaving its box, or with «Cobrar» right after it", async ({
  page,
}) => {
  await sale(page);
  const box = lines(page).first().getByRole("textbox");
  const before = (await button(page).textContent()) ?? "";
  await box.focus();
  await page.keyboard.type("12", { delay: 80 });
  await page.waitForTimeout(100);
  await expect(button(page)).toHaveText(before);
  await button(page).dispatchEvent("click");
  await expect(chargeWindow(page).getByText("12 m", { exact: true })).toBeVisible();
  await expect(chargeWindow(page).getByText("La venta cambió")).toHaveCount(0);
  await chargeWindow(page).getByRole("button", { name: "Volver" }).click();
  await expect(button(page)).not.toHaveText(before);
});

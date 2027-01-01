// CU-09 RF-PR-05: the price by hand: what is typed takes the place of the one there is, as in a browser's address bar, and it can be
// taken off, back to the calculated one: on the computer and on the phone.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { chooseMarkup } from "./markupSteps";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const box = (page: Page) => page.locator("#manual-price");
const takeOff = (page: Page) => page.getByRole("button", { name: "Quitar el precio a mano" });
const use = (page: Page) => page.getByRole("button", { name: "Usar este precio" });

const addCable = async (page: Page): Promise<void> => {
  await page.getByPlaceholder(/^Buscá un producto/).fill("cable");
  await page
    .getByRole("option", { name: /Cable unipolar/ })
    .first()
    .click();
};

test("RF-PR-05: on the computer, over the price there is; and «Quitar», in the window and in the line", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await addCable(page);
  await chooseMarkup(page, 100);
  const price = page.locator('[data-shortcut="sell.manualPrice"]');
  const calculated = await price.innerText();

  await price.click();
  await expect(box(page)).toBeFocused();
  await expect(takeOff(page)).toHaveCount(0);
  await page.keyboard.type("9000");
  await expect(box(page)).toHaveValue("9.000");
  await use(page).click();
  await expect(price).toHaveText("$ 9.000");

  // Out of the box and in again with a click: selected again; with a second click, the cursor.
  await price.click();
  await expect(box(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(box(page)).not.toBeFocused();
  await box(page).click();
  await page.keyboard.type("7500");
  await expect(box(page)).toHaveValue("7.500");
  await box(page).click();
  await page.keyboard.press("End");
  await page.keyboard.type("0");
  await expect(box(page)).toHaveValue("75.000");
  await takeOff(page).click();
  await expect(price).toHaveText(calculated);

  // Undone, and taken off in the line.
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(price).toHaveText("$ 9.000");
  await page.getByRole("button", { name: "Quitar", exact: true }).click();
  await expect(price).toHaveText(calculated);
});

test("RF-PR-05: on the phone too", async ({ browser }) => {
  const phone = await phoneContext(browser);
  const page = await phone.newPage();
  await signedIn(page, "/sell", e2ePhoneToken);
  await addCable(page);
  const open = async (): Promise<void> => {
    await page.getByText("Cable unipolar").first().click();
    await page.getByRole("button", { name: "Poner el precio a mano" }).click();
  };
  await open();
  await box(page).click();
  await page.keyboard.type("9000");
  await expect(box(page)).toHaveValue("9.000");
  await use(page).click();
  await page.getByRole("button", { name: "Poner el precio a mano" }).click();
  await takeOff(page).waitFor();
  await takeOff(page).click();
  await expect(page.getByText("Precio a mano:")).toHaveCount(0);
  await phone.close();
});

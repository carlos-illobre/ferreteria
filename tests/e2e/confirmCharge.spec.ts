// CU-09 RF-VE-15: «¿Cobrar $ 95.000?» before charging, with the mouse, the keyboard and on the phone; and its switch in
// Configuración, which follows the person to their other devices. In a cut, the tests of CU-25 go through it too.
import { expect, type Page, test } from "@playwright/test";
import { chargeWindow, confirmCharge } from "./confirmCharge";
import { e2eCarefulPhoneToken, e2eCarefulToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { lines } from "./shortcutsPage";
import { signedIn } from "./signedIn";
import { chooseMarkup } from "./markupSteps";

const done = (page: Page): ReturnType<Page["getByText"]> => page.getByText(/^Cobrado ·/);
const charge = (page: Page): ReturnType<Page["getByRole"]> =>
  page.getByRole("button", { name: /^Cobrar \$ [1-9]/ });

const sale = async (page: Page, token?: string): Promise<void> => {
  await signedIn(page, "/sell", token);
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("cable");
  await page.getByRole("option", { name: /Cable unipolar/ }).click();
  await chooseMarkup(page, 100);
};
const undo = async (page: Page): Promise<void> => {
  await expect(done(page)).toBeVisible();
  await page.getByRole("button", { name: "Deshacer" }).click();
};

test("it says what is about to be charged; «Volver» leaves the sale as it was", async ({ page }) => {
  await sale(page);
  await charge(page).click();
  const window = chargeWindow(page);
  for (const text of ["Cómo paga", "Efectivo", "Factura", "De mostrador", "1 producto"])
    await expect(window.getByText(text, { exact: true })).toBeVisible();
  await window.getByRole("button", { name: "Volver" }).click();
  await expect(window).toHaveCount(0);
  await expect(lines(page)).toHaveCount(1);
  expect(await done(page).count()).toBe(0);
});

test("two clicks in a hurry do not say yes; one after reading it does, once, and «Deshacer» is still there", async ({
  page,
}) => {
  await sale(page);
  await charge(page).click();
  // At once, without waiting for the window to stop coming in.
  await chargeWindow(page).getByRole("button", { name: "Cobrar", exact: true }).dispatchEvent("click");
  await page.waitForTimeout(300);
  expect(await done(page).count()).toBe(0);
  await confirmCharge(page);
  await expect(done(page)).toHaveCount(1);
  await undo(page);
  await expect(lines(page)).toHaveCount(1);
});

test("the arrows go from «Cobrar» to «Volver», and Enter goes back", async ({ page }) => {
  await sale(page);
  await charge(page).focus();
  await page.keyboard.press("Enter");
  const marked = chargeWindow(page).locator("[data-marked]");
  await expect(marked).toHaveText("Cobrar");
  await page.keyboard.press("ArrowLeft");
  await expect(marked).toHaveText("Volver");
  await page.keyboard.press("Enter");
  await expect(chargeWindow(page)).toHaveCount(0);
  expect(await done(page).count()).toBe(0);
});

test("RF-PR-13: with another price by now it is not charged: the window stays, with the new total", async ({
  page,
}) => {
  await sale(page);
  await page.route("**/api/sell/checkPrices", async (route) => {
    const { lines: sold } = route.request().postDataJSON() as { lines: { productId: string }[] };
    const newPrices = [
      {
        id: sold[0]?.productId,
        listPrice: 99_999,
        listIncludesVat: false,
        vatRate: 21,
        lastOrderDiscount: null,
      },
    ];
    await route.fulfill({ json: { newPrices, approval: null } });
  });
  await charge(page).click();
  const before = await chargeWindow(page).getByRole("heading").textContent();
  await confirmCharge(page);
  await expect(chargeWindow(page).getByText("Cambió el precio de 1 producto")).toBeVisible();
  await expect(chargeWindow(page).getByRole("heading")).not.toHaveText(before ?? "");
  expect(await done(page).count()).toBe(0);
  await page.unroute("**/api/sell/checkPrices");
});

test("on the phone, over «Cobrar»; switched off in Configuración, both the phone and the computer charge at once", async ({
  page,
  browser,
}) => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/sell", e2eCarefulPhoneToken);
  await phone.getByPlaceholder("Buscá un producto").fill("cable");
  await phone.getByRole("option", { name: /Cable unipolar/ }).click();
  await phone
    .getByRole("button", { name: /Cable unipolar/ })
    .first()
    .click();
  await phone.getByRole("radio", { name: /^100/ }).click();
  await phone.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
  await phone.getByRole("button", { name: "Cobrar", exact: true }).click();
  await charge(phone).click();
  await confirmCharge(phone);
  await undo(phone);

  await signedIn(phone, "/settings", e2eCarefulPhoneToken);
  const choice = phone.getByRole("switch", { name: "Confirmar antes de cobrar" });
  await expect(choice).toBeChecked();
  await choice.click();
  await expect(choice).not.toBeChecked();

  await sale(page, e2eCarefulToken);
  await charge(page).click();
  await expect(done(page)).toBeVisible();
  await expect(chargeWindow(page)).toHaveCount(0);
  await undo(page);
  // As it was, for whoever runs it again.
  await choice.click();
  await expect(choice).toBeChecked();
  await phone.context().close();
});

// RF-TE-03, RF-TE-06, RF-TE-12 to RF-TE-14, RF-TE-18, RF-TE-19, RF-TE-29 (ADR-0058): Vender with the keyboard, in a real
// browser. One test for each way a sale was charged, or changed, without meaning to.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { pressAfter } from "./shortcutsPage";
import { signedIn } from "./signedIn";

const finder = (page: Page): Locator => page.getByPlaceholder("Buscá un producto para sumarlo");
const charge = (page: Page): Locator => page.getByRole("button", { name: /^Cobrar \$/ });
const quantity = (page: Page): Locator => page.getByRole("textbox", { name: "Cantidad" });
const marked = (page: Page): Locator => page.locator("[data-marked]");

// «Cobrado» shows at once; the server hears of it later, once it can no longer be undone.
const done = (page: Page): Locator => page.getByText(/^Cobrado ·/);

// A sale with one product, ready to be charged, and the keyboard in place.
const openSale = async (page: Page): Promise<void> => {
  await signedIn(page, "/sell");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await finder(page).fill("silicona");
  await page.getByRole("option", { name: /Silicona acética/ }).click();
  await page.getByRole("radio", { name: /^100/ }).click();
  await expect(charge(page)).toBeEnabled();
};

// Keys as a barcode reader that types sends them: all at once.
const scan = async (page: Page, code: string): Promise<void> => {
  await Promise.all([...[...code].map((digit) => page.keyboard.press(digit)), page.keyboard.press("Enter")]);
};

// What an Enter should not have done has had time to be done.
const settled = (page: Page): Promise<void> => page.waitForTimeout(400);

test("with a row marked and the cursor on «Cobrar», Enter opens the row and does not charge", async ({
  page,
}) => {
  await openSale(page);
  await charge(page).focus();
  await page.keyboard.press("ArrowDown");
  await expect(marked(page)).toHaveCount(1);
  await expect(charge(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await settled(page);
  await expect(done(page)).toHaveCount(0);
});

test("a held Enter acts once", async ({ page }) => {
  await openSale(page);
  const before = Number(await quantity(page).inputValue());
  await page.locator("tbody").getByRole("button", { name: "Más", exact: true }).focus();
  for (let i = 0; i < 9; i += 1) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(quantity(page)).toHaveValue(String(before + 1));
  await settled(page);
  await expect(quantity(page)).toHaveValue(String(before + 1));
});

test("Enter in the empty search box does not charge", async ({ page }) => {
  await openSale(page);
  await finder(page).fill("");
  await finder(page).press("Enter");
  await settled(page);
  await expect(done(page)).toHaveCount(0);
  await expect(page.locator("tbody tr")).toHaveCount(1);
});

test("a barcode reader that types, with the cursor on «Cobrar», does not charge; a person's Enter does", async ({
  page,
}) => {
  await openSale(page);
  await charge(page).focus();
  await scan(page, "7791234567890");
  await settled(page);
  await expect(done(page)).toHaveCount(0);

  await expect(charge(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(done(page)).toBeVisible();
});

test("the arrows mark a row while the cursor stays in the search box", async ({ page }) => {
  await openSale(page);
  await finder(page).focus();
  await page.keyboard.press("ArrowDown");
  await expect(marked(page)).toContainText("Silicona acética");
  await expect(finder(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(marked(page)).toHaveCount(0);
});

test("Alt + «.» lists what else the row can do, and a number changes its markup", async ({ page }) => {
  await openSale(page);
  await finder(page).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Alt+.");
  const more = page.getByRole("menu", { name: "Otras cosas" });
  await expect(more.getByRole("menuitem").first()).toHaveAccessibleName(/^(Ver la foto|Sacarle una foto) /);
  await expect(more.getByRole("menuitem").nth(1)).toHaveAccessibleName("Actualizar el código de barras A");
  await expect(more.getByRole("menuitem", { name: "Ganancia 100 % La de ahora" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toBeHidden();
  await pressAfter(page, 700, "Alt+.");
  await page.keyboard.press("2");
  await expect(more).toBeHidden();
  await expect(page.getByRole("radio", { name: /^200/ })).toBeChecked();
  await expect(finder(page)).toHaveValue("");
  // As it was, for the other tests of the shop.
  await page.getByRole("radio", { name: /^100/ }).click();
});

test("Alt + 0 goes to the menu, where a letter alone opens its section; Esc comes back", async ({ page }) => {
  await openSale(page);
  await finder(page).focus();
  await page.keyboard.press("Alt+0");
  await expect(marked(page)).toHaveAccessibleName("Vender");
  await page.keyboard.press("Escape");
  await expect(finder(page)).toBeFocused();
  await pressAfter(page, 700, "Alt+0");
  await page.keyboard.press("c");
  await expect(page).toHaveURL(/\/customers$/);
});

// RF-TE-13, RF-TE-14, RF-TE-19 (S11, UI-4 and UI-6 to UI-8): a barcode reader that types, a button that is saving and a list
// left open do nothing nobody asked for.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { scan, watchScans } from "./scanTyped";
import { signedIn } from "./signedIn";
import { confirmCharge } from "./confirmCharge";
import { chooseMarkup, markupButton } from "./markupSteps";

const openWithKeyboard = async (page: Page, path: string): Promise<void> => {
  await watchScans(page);
  await signedIn(page, path);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
};

const settled = (page: Page): Promise<void> => page.waitForTimeout(400);
const charge = (page: Page): Locator => page.getByRole("button", { name: /^Cobrar \$/ });
const more = (page: Page): Locator => page.getByRole("menu", { name: "Otras cosas" });

const openSale = async (page: Page): Promise<void> => {
  await openWithKeyboard(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("silicona");
  await page.getByRole("option", { name: /Silicona acética/ }).click();
  await chooseMarkup(page, 100);
  await expect(charge(page)).toBeEnabled();
};

test("a code with a space inside, with the cursor on «Cobrar», does not charge; a person's space does", async ({
  page,
}) => {
  await openSale(page);
  await charge(page).focus();
  await scan(page, "AB 12");
  await settled(page);
  expect(await page.getByText(/^Cobrado ·/).count()).toBe(0);
  await page.keyboard.press("Space");
  await confirmCharge(page);
  await expect(page.getByText(/^Cobrado ·/)).toBeVisible();
});

test("a code read with «Otras cosas» open, or in the menu, chooses nothing", async ({ page }) => {
  await openSale(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Alt+.");
  await expect(more(page)).toBeVisible();
  await scan(page, "2134");
  await settled(page);
  await expect(markupButton(page, 100)).toBeVisible();
  await expect(more(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+0");
  await scan(page, "AB 12C");
  await settled(page);
  await expect(page).toHaveURL(/\/sell$/);
});

test("in Inventario, a code read is not the count", async ({ page }) => {
  await openWithKeyboard(page, "/count");
  await page.getByRole("button", { name: "Borrar", exact: true }).focus();
  await page.keyboard.press("7");
  await expect(page.getByText("7un.", { exact: true })).toBeVisible();
  await settled(page);
  await scan(page, "7791234567890");
  await settled(page);
  await expect(page.getByText("7un.", { exact: true })).toBeVisible();
});

test("in «Cargar ventas en papel», Tab goes from the suggestions to the next box, inside the window", async ({
  page,
}) => {
  await openWithKeyboard(page, "/sales");
  await page.getByRole("button", { name: "Cargar ventas en papel" }).focus();
  await page.keyboard.press("Enter");
  const box = page.getByRole("combobox").first();
  // The window puts the cursor in its first box a moment after it opens.
  await settled(page);
  await box.fill("cinta");
  await page.getByRole("option").first().waitFor();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(box).not.toBeFocused();
  await expect(page.getByRole("dialog").locator("input:focus")).toHaveCount(1);
  await page.keyboard.press("Shift+Tab");
  await expect(box).toBeFocused();
});

test("a shortcut right after the menu's letter finds its section open", async ({ page }) => {
  await openWithKeyboard(page, "/sell");
  await page.keyboard.press("Alt+0");
  await page.keyboard.press("c");
  await page.keyboard.down("Alt");
  await page.keyboard.up("Alt");
  await expect(page).toHaveURL(/\/customers$/);
});

test("«Otras cosas» goes with its screen", async ({ page }) => {
  await openSale(page);
  await page.goto("/customers");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Vender", exact: true }).click();
  await page.locator("tbody [data-mark-main]").first().waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Alt+.");
  await expect(more(page)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/customers$/);
  await expect(more(page)).toHaveCount(0);
});

test("Enter on a button that is saving does not save again", async ({ page }) => {
  let saves = 0;
  await page.route("**/api/roles/save", async (route) => {
    saves += 1;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await openWithKeyboard(page, "/roles");
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Rol que tarda");
  await page.getByRole("checkbox", { name: /^\s*Caja/ }).click();
  const create = page.locator("button").filter({ hasText: "Crear el rol" });
  await create.focus();
  await page.keyboard.press("Enter");
  await expect(create).toHaveAttribute("aria-busy", "true");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(create).toHaveCount(0);
  expect(saves).toBe(1);
});

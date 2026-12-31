// CU-10 RF-VE-16 RF-VE-17 RF-TE-07: the lines of the notebook page against the real backend, read by the invented reader: how the page says
// each one, the products alike picked with the keyboard, and what was picked last time chosen the next one.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const photo = "src/frontend/features/login/assets/local.jpg";
const cement = "Cemento de contacto Fixnova 250 cc";
const glue = "Adhesivo de contacto Suprabond transparente 100 ml";

const readPage = async (page: Page): Promise<Locator> => {
  await signedIn(page, "/sales");
  await page.getByRole("button", { name: "Cargar ventas en papel" }).click();
  await page.getByRole("button", { name: "Sacarle una foto al cuaderno" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto al cuaderno" });
  await camera.locator("input[type=file]").setInputFiles(photo);
  const dialog = page.getByRole("dialog", { name: "Cargar ventas en papel" });
  await expect(dialog.getByText(/^Se leyeron 3 ventas/)).toBeVisible();
  return dialog;
};
// The second sale of the page: «Contacto».
const box = (dialog: Locator): Locator => dialog.getByRole("combobox", { name: "Buscá el producto" }).nth(1);
const offered = (dialog: Locator): Locator => dialog.getByRole("group", { name: "Parecidos a «Contacto»" });

const saveTwo = async (page: Page, dialog: Locator): Promise<void> => {
  // The sandpaper, like nothing of the shop and without its price.
  await dialog.getByRole("button", { name: "Quitar la venta" }).last().click();
  const saved = page.waitForResponse((answer) => answer.url().endsWith("/api/sales/paper") && answer.ok());
  await dialog.getByRole("button", { name: "Guardar las 2 ventas" }).click();
  await saved;
};

test("RF-VE-16 RF-VE-17: lo parecido se elige con el teclado, y la próxima vez viene elegido hasta que se cambia", async ({
  page,
}) => {
  let dialog = await readPage(page);
  await expect(dialog.getByText("En el cuaderno: Disco corte Norton 115 ... 2 x 3500 efect.")).toBeVisible();
  await expect(dialog.getByText("Para revisar", { exact: true })).toHaveCount(1);
  await expect(offered(dialog).getByRole("button")).toHaveCount(2);

  // ↓ and Enter are the list's, with the cursor in its box; Tab goes on to the quantity.
  await box(dialog).focus();
  const text = await offered(dialog).getByRole("button").nth(1).innerText();
  const second = text.startsWith(cement) ? cement : glue;
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(box(dialog)).toHaveValue(second);
  await expect(offered(dialog)).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("textbox", { name: "Cantidad" }).nth(1)).toBeFocused();
  await saveTwo(page, dialog);

  // The disc was never confirmed: it is still to be checked.
  dialog = await readPage(page);
  await expect(box(dialog)).toHaveValue(second);
  await expect(dialog.getByText("Como la vez pasada", { exact: true })).toHaveCount(1);
  await expect(dialog.getByText("Para revisar", { exact: true })).toHaveCount(1);
  await dialog.getByRole("button", { name: /^Está bien/ }).click();
  await expect(dialog.getByText("Para revisar", { exact: true })).toHaveCount(0);

  const other = second === cement ? glue : cement;
  await box(dialog).fill(other);
  await dialog.getByRole("option", { name: other }).click();
  await expect(dialog.getByText("Como la vez pasada", { exact: true })).toHaveCount(0);
  await saveTwo(page, dialog);

  dialog = await readPage(page);
  await expect(box(dialog)).toHaveValue(other);
  await expect(dialog.getByText("Como la vez pasada", { exact: true })).toHaveCount(2);
});

test("RF-TE-04: las flechas llegan a lo parecido y Enter lo elige", async ({ page }) => {
  await page.route("**/api/sales/readNotebook", async (route) => {
    // Whole, not as it is read.
    const answer = await route.fetch({ headers: { ...route.request().headers(), accept: "*/*" } });
    const read = await answer.json();
    const [disc] = read.document.lines;
    const { productId: id, product: name } = disc;
    const option = { id, name, brand: "Norton", supplier: "IXNOVA", price: 3438, isDiscontinued: false };
    const alike = { ...disc, productId: null, product: "disco", match: null, options: [option] };
    await route.fulfill({ json: { ...read, document: { ...read.document, lines: [alike, disc, disc] } } });
  });
  const dialog = await readPage(page);
  const first = dialog.getByRole("group", { name: "Parecidos a «disco»" }).getByRole("button");
  await expect(first).toContainText("$ 3.438");
  // The arrows come a moment after the screen.
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await dialog.getByRole("combobox").first().focus();
  // Its list first, then the cursor out of the box.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  for (
    let presses = 0;
    presses < 12 && (await dialog.locator("[data-mark][data-marked]").count()) === 0;
    presses += 1
  )
    await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(first).toHaveCount(0);
  await expect(dialog.getByRole("combobox").first()).toHaveValue("Disco de corte Norton 115 x 1 mm metal");
});

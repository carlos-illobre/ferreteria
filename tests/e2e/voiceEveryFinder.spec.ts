// CU-06 RF-VE-19: searching a product by voice on the computer, in the other finders, in a window and with the keyboard, with a made-up dictation (fakeDictation.ts).
import { expect, type Locator, type Page, test } from "@playwright/test";
import { dictation } from "./fakeDictation";
import { openKeyboard } from "./shortcutsPage";
import { signedIn } from "./signedIn";

const sellBox = "Buscá un producto para sumarlo";
const mic = (page: Page | Locator): Locator => page.getByRole("button", { name: "Buscar por voz" });
const stop = (page: Page): Locator => page.getByRole("button", { name: "Dejar de escuchar" });
// By its name: while it listens it says something else inside.
const box = (page: Page | Locator, name = sellBox): Locator => page.getByLabel(name, { exact: true });

const speak = async (page: Page, ...ways: string[]): Promise<void> => {
  await mic(page).click();
  await expect(stop(page)).toBeVisible();
  await dictation.hears(page, ...ways);
  await dictation.ends(page);
};

test.beforeEach(({ page }) => dictation.install(page));

test("RF-VE-19: en Productos filtra la lista; en Inventario y en un pedido, sugiere", async ({ page }) => {
  await signedIn(page, "/catalog");
  await speak(page, "cables unipolares");
  await expect(box(page, "Buscá por nombre, marca o código")).toHaveValue("cables unipolares");
  await expect(page.locator("tbody [data-mark-main]").first()).toContainText("Cable unipolar");
  await page.goto("/count");
  await speak(page, "silicona acética");
  await expect(page.getByRole("option").first()).toContainText("Silicona acética");
  await page.goto("/order/P-0043");
  await speak(page, "llave");
  await expect(page.getByRole("option").first()).toContainText(/llave/i);
});

test("RF-VE-19: en una ventana, el suyo", async ({ page }) => {
  // With no product in sight, the window asks for it.
  await page.route("**/api/count/count", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), suggestions: [] } });
  });
  await signedIn(page, "/count");
  await expect(page.getByText("Escaneá un producto")).toBeVisible();
  await page.getByRole("button", { name: "Dar de baja unidades" }).click();
  const window = page.getByRole("dialog");
  await mic(window).click();
  await dictation.hears(page, "silicona acética");
  await dictation.ends(page);
  await expect(window.getByRole("option").first()).toContainText("Silicona acética");
});

test("RF-VE-19 RF-TE-20: con el teclado, Alt + H escucha y otra vez termina; está en Atajos", async ({
  page,
}) => {
  await openKeyboard(page, "/sell");
  await expect(mic(page)).toBeVisible();
  // Its letter is on the microphone, apart from the box's.
  await page.keyboard.down("Alt");
  const letter = (key: string): Promise<number | undefined> =>
    page
      .locator("[data-shortcut-letter]")
      .filter({ hasText: key })
      .boundingBox()
      .then((place) => place?.x);
  expect((await letter("H")) ?? 0).toBeGreaterThan(((await letter("B")) ?? 0) + 300);
  await page.keyboard.up("Alt");
  await page.keyboard.press("Alt+h");
  await expect(stop(page)).toBeVisible();
  await dictation.hears(page, "silicona acética");
  await box(page).press("Enter");
  await expect(page.getByRole("option").first()).toContainText("Silicona acética");
  await expect(page.getByText("La venta está vacía")).toBeVisible();
  await page.goto("/shortcuts");
  await page.getByRole("button", { name: "Toda la aplicación" }).click();
  await expect(page.getByText("Buscar un producto por voz").first()).toBeVisible();
});

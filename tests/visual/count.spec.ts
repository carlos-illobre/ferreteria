// CU-11 Inventario (/count): the approved look of the screen, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openCount = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/count", { mode, ready: "Contados hoy" });

const KEY = 'Llave ajustable profesional 6" serie 700 Cr-V';

// The computer searches in the row over the card; the phone, in a sheet.
const find = async (page: Page, query: string): Promise<void> => {
  if (isPhone()) {
    await page.getByRole("button", { name: "Buscar otro producto" }).click();
    await page.getByPlaceholder("Escribí parte del nombre").fill(query);
  } else await page.getByPlaceholder("Buscá un producto para contarlo").fill(query);
};

const press = async (page: Page, keys: string): Promise<void> => {
  for (const key of keys) await page.getByRole("button", { name: key, exact: true }).click();
};

// Tapping the keypad scrolls the phone's page down; the shot is of its top, as the screen opens.
const toTop = async (page: Page): Promise<void> => {
  await page.mouse.move(195, 400);
  await page.mouse.wheel(0, -3000);
  await page.waitForFunction(() => window.scrollY === 0);
};

// The keypad's «⌫» is not in the app's fonts: each machine draws it with its own symbol font, so its
// key is masked (the rest of the keypad is compared).
const countShot = (page: Page, name: string): Promise<void> =>
  shot(page, name, { mask: [page.getByRole("button", { name: "Borrar", exact: true })] });

const save = async (page: Page): Promise<void> => {
  await press(page, "7");
  await page.getByRole("button", { name: "Guardar y seguir" }).click();
  await page.getByText("Escaneá un producto").waitFor();
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openCount(page, mode);
    await countShot(page, "count-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openCount(page));

  test("finder", async ({ page }) => {
    await find(page, "llave");
    await countShot(page, "count-finder");
  });

  test("place and minimum", async ({ page }) => {
    await page
      .getByRole("button", { name: isPhone() ? "Cambiar" : "Cambiar la ubicación y el mínimo" })
      .click();
    await countShot(page, "count-place");
  });

  test("write-off", async ({ page }) => {
    await page.getByRole("button", { name: "Dar de baja unidades" }).click();
    await countShot(page, "count-write-off");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openCount(page));

  test("finder with no results", async ({ page }) => {
    await find(page, "zzzz");
    await countShot(page, "count-finder-none");
  });

  // A counted product counted again with another quantity: the difference goes to Anomalías (RF-IN-05).
  test("different count", async ({ page }) => {
    await find(page, "llave");
    await page.getByRole(isPhone() ? "button" : "option", { name: new RegExp(`^${KEY}`) }).click();
    await press(page, "7");
    await toTop(page);
    await countShot(page, "count-different");
  });

  test("saved: ready for the next one", async ({ page }) => {
    await save(page);
    await toTop(page);
    await countShot(page, "count-saved");
  });

  // With no product on screen the write-off window searches it first.
  test("write-off without a product", async ({ page }) => {
    test.skip(isPhone());
    await save(page);
    await page.getByRole("button", { name: "Dar de baja unidades" }).click();
    await countShot(page, "count-write-off-pick");
  });
});

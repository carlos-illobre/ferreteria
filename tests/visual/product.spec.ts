// CU-07 CU-08 Ficha de producto (/product/<id>): the approved look of the screen, its layers and its states.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

// Nothing scrolls any more: the same place twice.
const isStill = async (page: Page): Promise<void> => {
  const place = (): Promise<string> =>
    page.evaluate(() => [...document.querySelectorAll("*")].map((one) => one.scrollTop).join());
  await expect(async () => {
    const before = await place();
    await page.waitForTimeout(100);
    expect(await place()).toBe(before);
  }).toPass();
};

// p3, the llave ajustable: the one with everything (location, minimum, two barcodes).
const openProduct = (page: Page, id = "p3", mode: Mode = "light"): Promise<void> =>
  open(page, `/product/${id}`, { mode, ready: "Agregar a la venta" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openProduct(page, "p3", mode);
    await shot(page, "product-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openProduct(page));

  test("location and minimum", async ({ page }) => {
    await page.getByRole("button", { name: "Editar ubicación y mínimo" }).click();
    await page.getByRole("dialog", { name: "Ubicación y mínimo" }).waitFor();
    await shot(page, "product-place");
  });

  test("write-off", async ({ page }) => {
    await page.getByRole("button", { name: "Dar de baja" }).click();
    await page.getByRole("dialog", { name: "Dar de baja" }).waitFor();
    await shot(page, "product-write-off");
  });

  test("history, 1 year (computer)", async ({ page }) => {
    test.skip(isPhone());
    await page.getByRole("radio", { name: "1 año" }).click();
    await page.getByText("en 1 año").waitFor();
    await shot(page, "product-year");
  });

  // RF-IN-11: tapping the photo enlarges it; deleting it asks first.
  test("delete the photo", async ({ page }) => {
    await page.getByRole("button", { name: /tocá para verla grande$/ }).click();
    await page.getByRole("button", { name: "Borrar la foto" }).waitFor();
    await shot(page, "product-photo");
    await page.getByRole("button", { name: "Borrar la foto" }).click();
    await page.getByRole("dialog", { name: "¿Borrar la foto?" }).waitFor();
    await shot(page, "product-photo-delete");
  });

  // RF-VE-10: taking a code off asks first.
  test("take a code off", async ({ page }) => {
    if (isPhone()) {
      await page
        .getByText(/^Datos/)
        .first()
        .click();
      // The screen goes down by itself first.
      await expect(page.getByText("Asociar otro código")).toBeInViewport({ ratio: 1 });
      await isStill(page);
    }
    await page.getByRole("button", { name: "Quitar el código" }).last().click();
    await page.getByRole("dialog", { name: "¿Quitar el código?" }).waitFor();
    await shot(page, "product-code-remove");
  });

  // On the phone the data and the history fold under «Datos» and «Historial»; opened, the screen scrolls
  // by itself until the fold's end is in sight.
  for (const [fold, name, last] of [
    ["Datos", "data", "Asociar otro código"],
    ["Historial", "history", "Precio de lista sin IVA"],
  ] as const) {
    test(`${fold} (phone)`, async ({ page }) => {
      test.skip(!isPhone());
      await page
        .getByRole("group")
        .filter({ hasText: fold })
        .getByText(new RegExp(`^${fold}`))
        .first()
        .click();
      await expect(page.getByText(last)).toBeInViewport({ ratio: 1 });
      await shot(page, `product-${name}`);
    });
  }
});

test.describe("states", () => {
  // p8: discontinued, the notice on top (RF-LP-14).
  test("discontinued", async ({ page }) => {
    await openProduct(page, "p8");
    await shot(page, "product-discontinued");
  });

  // p4, never sold: no price until a % is chosen (RF-PR-03).
  test("without price", async ({ page }) => {
    test.skip(isPhone());
    await openProduct(page, "p4");
    await shot(page, "product-no-price");
  });

  // «Otro» asks why and, without it, the button stays off.
  test("write-off, other reason", async ({ page }) => {
    test.skip(isPhone());
    await openProduct(page);
    await page.getByRole("button", { name: "Dar de baja" }).click();
    await page.getByRole("dialog", { name: "Dar de baja" }).getByRole("radio", { name: "Otro" }).click();
    await shot(page, "product-write-off-other");
  });
});

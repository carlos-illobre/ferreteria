// CU-27 P-26 A supplier's sheet (/lists/sheet/:id): the approved look of invented sheets of every shape.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openSheet = async (page: Page, id: string, mode: Mode = "light"): Promise<void> => {
  await open(page, `/lists/sheet/${id}`, { mode });
  await page.getByRole("grid").waitFor();
};

for (const mode of ["light", "dark"] as const) {
  // RF-VP-07, RF-VP-09, RF-VP-11: a letterhead, the header on row 9, a group and three tabs.
  test(`letterhead and groups, ${mode}`, async ({ page }) => {
    await openSheet(page, "ixnova", mode);
    await shot(page, "sheet-default");
  });
}

// RF-VP-09, RF-VP-24: the header stays; a row that is no product, in grey.
test("scrolled", async ({ page }) => {
  await openSheet(page, "ixnova");
  await page.getByRole("grid").evaluate((grid) => (grid.scrollTop = 1200));
  await expect(page.getByText("consultar", { exact: true })).toBeVisible();
  await shot(page, "sheet-scrolled");
});

test("another tab", async ({ page }) => {
  await openSheet(page, "ixnova");
  if (isPhone()) await page.getByRole("button", { name: "Hojas de la planilla" }).click();
  await page.getByRole(isPhone() ? "menuitem" : "radio", { name: "Cambios de precios" }).click();
  await page.getByText("Precio anterior").waitFor();
  await shot(page, "sheet-tab");
});

test("header on row 1", async ({ page }) => {
  await openSheet(page, "erpa");
  await shot(page, "sheet-row-1");
});

test("two blocks side by side", async ({ page }) => {
  await openSheet(page, "herrajes");
  await shot(page, "sheet-blocks");
});

// RF-VP-04, RF-VP-09: nobody read it: the letters of the columns.
test("pending", async ({ page }) => {
  await openSheet(page, "bulonera-oeste");
  await shot(page, "sheet-pending");
});

// RF-VP-15: the eye hides every number, with «$» or without it.
test("prices hidden", async ({ page }) => {
  await openSheet(page, "herrajes");
  await page.getByRole("button", { name: "Ocultar los importes" }).click();
  await expect(page.getByText("****").first()).toBeVisible();
  // Away from the button: whether its bubble was out depended on the moment.
  await page.mouse.move(0, 0);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await shot(page, "sheet-hidden");
});

// RF-VP-15: every digit of the prices in sight, and what copying them gives.
const digitsOfPrices = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const amounts = [...document.querySelectorAll("[data-amount]")];
    getSelection()?.selectAllChildren(document.body);
    const copied = String(getSelection());
    getSelection()?.removeAllRanges();
    if (!amounts.length || !copied.includes("****")) return ["nothing to look at"];
    return amounts.map(({ textContent }) => textContent).filter((text) => /\d/.test(text));
  });

const search = async (page: Page, text: string): Promise<void> => {
  await page.getByPlaceholder("Buscá en la planilla").fill(text);
  await page.getByRole("status").first().waitFor();
};

for (const mode of ["light", "dark"] as const) {
  // RF-VP-16, RF-VP-19: what matches, the third of them, and how many each tab has.
  test(`searching, ${mode}`, async ({ page }) => {
    await openSheet(page, "ixnova", mode);
    await search(page, "silicona fixnova");
    for (let step = 0; step < 2; step += 1) await page.getByRole("button", { name: "La siguiente" }).click();
    await page.getByText("3 de 12").waitFor();
    await shot(page, "sheet-search");
  });
}

// RF-VP-17
test("only the rows that match", async ({ page }) => {
  await openSheet(page, "ixnova");
  await search(page, "silicona fixnova");
  await page.getByRole("switch", { name: "Ver solo esas filas" }).click();
  await shot(page, "sheet-only");
});

// RF-VP-19
test("no matches", async ({ page }) => {
  await openSheet(page, "ixnova");
  await search(page, "amoladora");
  await page.getByText("Tampoco en las otras hojas de la planilla.").waitFor();
  await shot(page, "sheet-none");
});

const openRow = async (page: Page, text: string): Promise<void> => {
  // By its description, the column in sight on the phone too.
  await page.getByRole("row").filter({ hasText: text }).locator('[aria-colindex="3"]').click();
  await page.getByText("Los precios de acá son los del proveedor").waitFor();
};

for (const mode of ["light", "dark"] as const) {
  // RF-VP-21, RF-VP-22: our price and stock, and the whole row apart.
  test(`the product of a row, ${mode}`, async ({ page }) => {
    await openSheet(page, "ixnova", mode);
    await search(page, "silicona fixnova");
    await openRow(page, "0010280/1");
    await page.getByText("Precio de venta").waitFor();
    await shot(page, "sheet-product");
  });
}

// RF-VP-24
test("a row that is no product", async ({ page }) => {
  await openSheet(page, "ixnova");
  await search(page, "silicona fixnova");
  await openRow(page, "0020784/3");
  await page.getByText("Esta fila no es un producto de la lista").waitFor();
  await shot(page, "sheet-no-product");
});

// RF-VP-25: only the block that was touched, and the other one a tap away.
test("a row with two products", async ({ page }) => {
  await openSheet(page, "herrajes");
  await page.getByRole("grid").locator('[aria-colindex="5"]').nth(4).click();
  await page.getByRole("button", { name: "Ver el otro producto de la fila" }).waitFor();
  await shot(page, "sheet-two-products");
});

// RF-VP-15: searching a part of a price with the eye closed does not cut it, nor is it read in the row's data.
test("no price can be read with the eye closed", async ({ page }) => {
  await openSheet(page, "ixnova");
  await search(page, "9");
  await expect(page.locator("[data-amount] mark").first()).toBeVisible();
  await page.getByRole("button", { name: "Ocultar los importes" }).click();
  await expect(page.locator("[data-amount] mark")).toHaveCount(0);
  expect(await digitsOfPrices(page)).toEqual([]);
  await search(page, "4.980");
  expect(await digitsOfPrices(page)).toEqual([]);
  await openRow(page, "0010280/1");
  expect(await digitsOfPrices(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Mostrar los importes" }).click();
  await expect(page.getByRole("grid").getByText("4.980").first()).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "0010280/1" })).toContainText("$ 4.980,50");
});

// RF-VP-26: the row the arrows are at.
test("with the keyboard", async ({ page }) => {
  await openSheet(page, "erpa");
  await page.getByRole("grid").focus();
  for (let step = 0; step < 3; step += 1) await page.keyboard.press("ArrowDown");
  await shot(page, "sheet-cursor");
});

// RF-VP-12: only the sheet goes sideways, on every phone.
test("nothing else goes sideways", async ({ page }) => {
  test.skip(!isPhone());
  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await openSheet(page, "erpa");
    const wider = await page.evaluate(() =>
      [...document.querySelectorAll("body *")]
        .filter((one) => !one.closest("[role=grid]") && one.getBoundingClientRect().right > innerWidth + 1)
        .map((one) => one.className),
    );
    expect(wider).toEqual([]);
  }
});

// RF-VP-03: another one replaced it.
test("not kept any more", async ({ page }) => {
  await open(page, "/lists/sheet/otra", { ready: "Esa planilla ya no está" });
  await shot(page, "sheet-missing");
});

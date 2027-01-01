// CU-07 CU-09 RF-PR-02 RF-PR-03: the profit of a product is one of the options, or any whole % from 0 to 1000 typed in «Otro»,
// remembered for its next sale: on the computer and on the phone. With the arrows alone: markupByArrows.spec.ts.
import { expect, test, type Page } from "@playwright/test";
import { chargeSale } from "./confirmCharge";
import { e2ePhoneToken } from "./e2eSession";
import { chooseMarkup, markupButton, markupOption, otherBox } from "./markupSteps";
import { phoneContext } from "./phoneContext";
import { finder } from "./sellSteps";
import { signedIn } from "./signedIn";

const why = "Tiene que ser un número entero de 0 a 1000.";
const refused = ["1500", "33,5", "12abc", "-5"];

const addByMouse = async (page: Page, words: string, name: RegExp): Promise<void> => {
  await finder(page).fill(words);
  await page.getByRole("option", { name }).first().click();
};

test("RF-PR-02: with a profit, a button says it and opens the options and «Otro», which takes any whole %", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await addByMouse(page, "cable", /Cable unipolar/);
  await chooseMarkup(page, 100);
  await expect(page.getByRole("radiogroup", { name: "Ganancia" })).toHaveCount(0);
  await markupButton(page, 100).click();
  const options = page.getByRole("radiogroup", { name: "Ganancia" }).getByRole("radio");
  await expect(options).toHaveText(["300 %", "200 %", "100 %", "50 %", "25 %"]);
  await expect(markupOption(page, 100)).toBeChecked();
  await markupOption(page, 50).click();
  await expect(options).toHaveCount(0);

  await markupButton(page, 50).click();
  for (const text of refused) {
    await otherBox(page).fill(text);
    await otherBox(page).press("Enter");
    await expect(page.getByText(why)).toBeVisible();
    await expect(otherBox(page)).toHaveValue(text);
  }
  await expect(markupButton(page, 50)).toBeVisible();
  await otherBox(page).fill("137");
  await otherBox(page).press("Enter");
  await expect(otherBox(page)).toHaveCount(0);
  await expect(markupButton(page, 137)).toBeVisible();

  // It is in its box, with none of the options chosen; a click outside, or Esc, leaves it as it was.
  await markupButton(page, 137).click();
  await expect(otherBox(page)).toHaveValue("137");
  await expect(page.getByRole("radio", { checked: true }).filter({ hasText: "%" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(otherBox(page)).toHaveCount(0);
  await expect(markupButton(page, 137)).toBeVisible();
});

test("RF-PR-02 RF-PR-03: never sold, the options are in sight; what is typed in «Otro» is remembered for the next sale", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await addByMouse(page, "cemento", /Cemento de contacto/i);
  await expect(page.getByRole("radiogroup", { name: "Ganancia" }).getByRole("radio")).toHaveText([
    "300%",
    "200%",
    "100%",
    "50%",
    "25%",
    "Otro",
  ]);
  await page.getByRole("radio", { name: "Otro" }).click();
  await expect(otherBox(page)).toBeFocused();
  await page.keyboard.type("1500");
  await page.getByRole("button", { name: "Usar" }).click();
  await expect(page.getByText(why)).toBeVisible();
  await otherBox(page).fill("137");
  await page.getByRole("button", { name: "Usar" }).click();
  await expect(markupButton(page, 137)).toBeVisible();
  const charged = page.waitForResponse((response) => response.url().endsWith("/api/sell/charge"));
  await chargeSale(page);
  expect((await charged).ok()).toBe(true);

  await page.reload();
  await addByMouse(page, "cemento", /Cemento de contacto/i);
  await expect(markupButton(page, 137)).toBeVisible();
  await page
    .getByRole("button", { name: /^Cemento de contacto/i })
    .first()
    .click();
  const product = page.getByRole("dialog", { name: "Producto" });
  await expect(product.getByRole("radio", { name: "Otro 137%" })).toBeChecked();
  await expect(product.getByText("+ 137 %", { exact: true })).toBeVisible();
});

test("RNF-06: on the phone «Otro» opens a sheet with its box", async ({ browser }) => {
  const page = await (await phoneContext(browser)).newPage();
  await signedIn(page, "/sell", e2ePhoneToken);
  await page.getByPlaceholder("Buscá un producto").fill("cable");
  await page.getByRole("option", { name: /Cable unipolar/ }).click();
  await page
    .getByRole("button", { name: /^Cable unipolar/ })
    .first()
    .click();
  await page.getByRole("radio", { name: /^Otro/ }).click();
  const sheet = page.getByRole("dialog", { name: "Otra ganancia" });
  await expect(otherBox(page)).toBeFocused();
  for (const text of refused) {
    await otherBox(page).fill(text);
    await sheet.getByRole("button", { name: "Usar" }).click();
    await expect(sheet.getByText(why)).toBeVisible();
  }
  await otherBox(page).fill("137");
  await sheet.getByRole("button", { name: "Usar" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Otro 137%" })).toBeChecked();
  await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
  await expect(page.getByText(/c\/u · 137 %/)).toBeVisible();
  await page.context().close();
});

test("RF-PR-02: Productos and the product's own screen remember it too", async ({ page }) => {
  await signedIn(page, "/product/00000000-0000-7000-8000-000000000103");
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/product/markup"));
  await page.getByRole("radio", { name: /^Otro/ }).click();
  await otherBox(page).fill("45");
  await otherBox(page).press("Enter");
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Otro 45%" })).toBeChecked();
});

test("RF-PR-12: with the eye on, no box nor button says the profit that is none of the options", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await addByMouse(page, "cable", /Cable unipolar/);
  await chooseMarkup(page, 100);
  await markupButton(page, 100).click();
  await otherBox(page).fill("137");
  await otherBox(page).press("Enter");
  await expect(markupButton(page, 137)).toBeVisible();
  await page.getByRole("button", { name: "Ocultar los importes" }).click();
  const covered = page.locator("tbody").getByRole("button", { name: "Ganancia ** %" });
  await covered.click();
  await expect(otherBox(page)).toHaveValue("");
  await expect(page.getByText("137")).toHaveCount(0);
  // Nothing typed, nothing applied, and nothing told.
  await otherBox(page).press("Enter");
  await expect(page.getByText("Falta el porcentaje.")).toBeVisible();
  await page.keyboard.press("Escape");
  if (await otherBox(page).count()) await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: /^Cable unipolar/ })
    .first()
    .click();
  await page.getByRole("radio", { name: /^Otro/ }).click();
  await expect(otherBox(page)).toBeFocused();
  await expect(otherBox(page)).toHaveValue("");
  await expect(page.getByText("137")).toHaveCount(0);
});

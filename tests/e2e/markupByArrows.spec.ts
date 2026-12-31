// CU-24 RF-TE-19 RF-TE-39 to RF-TE-41 RF-PR-02: the profit of a line chosen, or typed in «Otro», with the arrows and Enter alone.
import { expect, test } from "@playwright/test";
import { go, marked, openMore, press, write } from "./keyboardSteps";
import { chooseMarkup, markupButton, otherBox } from "./markupSteps";
import { add, chargeIt, finder, lines, look, open } from "./sellSteps";

const why = "Tiene que ser un número entero de 0 a 1000.";

test("RF-TE-39 RF-TE-41: never sold, a whole sale at 137 % with the arrows and Enter", async ({ page }) => {
  await open(page);
  await add(page, "cinta");
  await expect(marked(page)).toHaveText("300%");
  await look(page);
  await go(page, "ArrowRight", "Otro");
  await press(page, "Enter");
  await expect(otherBox(page)).toBeFocused();
  await write(page, "1500");
  await press(page, "Enter");
  await expect(page.getByText(why)).toBeVisible();
  await expect(otherBox(page)).toBeFocused();
  await press(page, "Backspace", "Backspace", "Backspace");
  await write(page, "37");
  await press(page, "Enter");
  await expect(markupButton(page, 137)).toBeVisible();
  await expect(finder(page)).toBeFocused();
  await expect(marked(page)).toContainText(/cinta/i);
  await look(page);
  await chargeIt(page);
});

test("RF-TE-41: «Otro» left with Esc, the profit is still missing and the arrows go back to it", async ({
  page,
}) => {
  await open(page);
  await add(page, "tornillo");
  await look(page);
  await go(page, "ArrowRight", "Otro");
  await press(page, "Enter");
  await expect(otherBox(page)).toBeFocused();
  // Out of the box, and out of its window (RF-TE-09).
  await press(page, "Escape", "Escape");
  await expect(otherBox(page)).toHaveCount(0);
  await expect(marked(page)).toHaveCount(1);
  await go(page, "ArrowUp", /tornillo/i);
  await go(page, "ArrowDown", /^300%$/);
  await press(page, "Enter");
  await expect(markupButton(page, 300)).toBeVisible();
});

test("RF-TE-39 RF-TE-40: already priced, its profit is changed in «Producto», and the sale charged", async ({
  page,
}) => {
  await open(page);
  await add(page, "norton");
  await look(page);
  if (await marked(page).filter({ hasText: "300%" }).count()) await press(page, "Enter");
  await look(page);
  await go(page, "ArrowDown", /norton/i);
  await press(page, "Enter");
  const product = page.getByRole("dialog", { name: "Producto" });
  await expect(product.getByRole("textbox", { name: "Cantidad" })).toBeFocused();
  await look(page);
  await go(page, "ArrowDown", /^\d+%$/);
  await go(page, "ArrowRight", /^Otro/);
  await press(page, "Enter");
  await expect(otherBox(page)).toBeFocused();
  await write(page, "42");
  await press(page, "Enter");
  await expect(product.getByRole("radio", { name: "Otro 42%" })).toBeChecked();
  await expect(marked(page).last()).toHaveText("Otro 42%");
  await go(page, "ArrowDown", "Ver la ficha completa");
  await go(page, "ArrowRight", "Cerrar");
  await press(page, "Enter");
  await expect(product).toHaveCount(0);
  await expect(markupButton(page, 42)).toBeVisible();
  await look(page);
  await chargeIt(page);
});

test("RF-TE-19: «Otras cosas» opens the profit of a line, with the one there is marked", async ({ page }) => {
  await open(page);
  await finder(page).fill("cable");
  await page
    .getByRole("option", { name: /Cable unipolar/ })
    .first()
    .click();
  await chooseMarkup(page, 100);
  await finder(page).focus();
  await press(page, "ArrowDown");
  await openMore(page);
  await expect(page.getByRole("menuitem", { name: /^Ganancia 100 %/ })).toBeVisible();
  await page.waitForTimeout(80);
  await press(page, "g");
  await expect(marked(page).last()).toHaveText("100 %");
  await look(page);
  await press(page, "ArrowDown", "Enter");
  await expect(markupButton(page, 50)).toBeVisible();
  await expect(finder(page)).toBeFocused();
  await expect(marked(page)).toContainText("Cable unipolar");
  await look(page);
  await openMore(page);
  await page.waitForTimeout(80);
  await press(page, "g");
  await look(page);
  await go(page, "ArrowDown", "25 %");
  // The box, after the options: Enter goes in.
  await press(page, "ArrowDown", "Enter");
  await expect(otherBox(page)).toBeFocused();
  await write(page, "137");
  await press(page, "Enter");
  await expect(markupButton(page, 137)).toBeVisible();
  await expect(lines(page)).toHaveCount(1);
});

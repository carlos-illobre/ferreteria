// CU-09 RF-PR-02: the profit of a line of the sale, on the computer: a product never sold has its options in sight; any other,
// the button «Ganancia 100 %», which opens them.
import { expect, type Locator, type Page } from "@playwright/test";

const says = (markup: number): RegExp => new RegExp(`^${markup}\\s?%$`);

// The button of the first line that has a profit, or the one that says so much.
export const markupButton = (page: Page, markup?: number): Locator =>
  page
    .locator("tbody")
    .getByRole("button", { name: markup === undefined ? /^Ganancia/ : `Ganancia ${markup} %`, exact: true })
    .first();
export const markupOption = (page: Page, markup: number): Locator =>
  page.getByRole("radio", { name: says(markup) }).first();
// The window of the button, or the one of «Otro».
export const otherBox = (page: Page): Locator => page.locator("#other-markup");

export const chooseMarkup = async (page: Page, markup: number): Promise<void> => {
  const option = markupOption(page, markup);
  await expect(option.or(markupButton(page)).first()).toBeVisible();
  if (!(await option.count())) await markupButton(page).click();
  await option.click();
  await expect(markupButton(page, markup)).toBeVisible();
};

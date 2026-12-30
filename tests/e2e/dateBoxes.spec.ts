// RF-GE-16, docs/ux/lineamientos.md «Fechas»: the box of a date, typed or chosen on its calendar, with the mouse, the
// keyboard and the phone. Nothing is saved.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { e2ePayrollToken, e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const cell = (page: Page, date: string): Locator =>
  page.locator(`:is([data-day="${date}"], [data-cell="${date}"]):not([inert] *)`);
const calendar = (page: Page): Locator => page.locator('[data-mark="grid"]:not([inert] *)');
const marked = (page: Page): Locator => page.locator("[data-marked]:not([inert] *)");
const paidOn = (page: Page): Locator => page.getByRole("textbox", { name: "Se pagó el" });

const openCost = async (page: Page, token?: string): Promise<void> => {
  await signedIn(page, "/expenses", token);
  await page
    .getByRole("button", { name: /^Anotar/ })
    .first()
    .click();
  await expect(paidOn(page)).toHaveValue("Mié 16/12/2026");
};

test("RF-GE-16: a click opens it, what is typed moves it, and a day of 2009 is four clicks away", async ({
  page,
}) => {
  await openCost(page);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await paidOn(page).click();
  await expect(cell(page, "2026-12-16")).toHaveAttribute("aria-pressed", "true");
  await expect(cell(page, "2026-12-17")).toBeDisabled();
  await paidOn(page).pressSequentially("15032020");
  await expect(cell(page, "2020-03-15")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Marzo 2020" }).click();
  await cell(page, "2009").click();
  await cell(page, "2009-05").click();
  await cell(page, "2009-05-04").click();
  await expect(calendar(page)).toHaveCount(0);
  await expect(paidOn(page)).toBeFocused();
  await expect(paidOn(page)).toHaveValue("04/05/2009");
  // Out of the limits, it goes back to the one it had.
  const why = page
    .getByRole("dialog", { name: "Anotar un costo fijo" })
    .getByText("Tiene que ser hasta el 16/12/2026.");
  await paidOn(page).click();
  await paidOn(page).fill("17/12/2026");
  await expect(page.getByRole("group").filter({ has: cell(page, "2009-05-04") })).toContainText(
    "Tiene que ser hasta el 16/12/2026.",
  );
  await page.keyboard.press("Tab");
  await expect(paidOn(page)).toHaveValue("Lun 04/05/2009");
  await expect(why).toBeVisible();
  await paidOn(page).fill("15/12/2026");
  await expect(why).toHaveCount(0);
});

test("RF-GE-16: with the keyboard: ↓ goes in, the arrows move, Enter chooses, Esc closes and Tab goes on", async ({
  page,
}) => {
  await openCost(page);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await paidOn(page).focus();
  await page.keyboard.press("ArrowDown");
  await expect(cell(page, "2026-12-16")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(marked(page)).toHaveAttribute("data-day", "2026-12-15");
  await page.keyboard.press("ArrowUp");
  await expect(marked(page)).toHaveAttribute("data-day", "2026-12-08");
  await page.keyboard.press("Enter");
  await expect(calendar(page)).toHaveCount(0);
  await expect(paidOn(page)).toHaveValue("08/12/2026");
  await expect(paidOn(page)).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await expect(cell(page, "2026-12-08")).toBeFocused();
  await page.keyboard.press("PageUp");
  await expect(page.locator("[data-day]:focus")).toHaveAttribute("data-day", /^2026-11/);
  await page.keyboard.press("Escape");
  await expect(calendar(page)).toHaveCount(0);
  // Only the calendar: the window is still open.
  await expect(paidOn(page)).toBeFocused();

  // Coming in with Tab, what is typed goes over the date.
  await page.keyboard.press("Shift+Tab");
  await expect(paidOn(page)).not.toBeFocused();
  await page.keyboard.press("Tab");
  await expect(paidOn(page)).toBeFocused();
  await page.keyboard.type("08122026");
  await expect(paidOn(page)).toHaveValue("08122026");

  const next = async (): Promise<string> => {
    await page.keyboard.press("Tab");
    await expect(calendar(page)).toHaveCount(0);
    await expect(paidOn(page)).not.toBeFocused();
    return page.evaluate(() => String(document.activeElement?.outerHTML).slice(0, 80));
  };
  const fromBox = await next();
  expect(fromBox).not.toContain("<body");
  await paidOn(page).focus();
  await page.keyboard.press("ArrowDown");
  await expect(cell(page, "2026-12-08")).toBeFocused();
  expect(await next()).toBe(fromBox);
});

test("RF-GE-16: a box of a month opens the months", async ({ page }) => {
  await signedIn(page, "/business", e2ePayrollToken);
  await page.getByRole("button", { name: /^Agregar (el comercio|otro)$/ }).click();
  const month = page.getByRole("textbox", { name: "Primer mes acá" });
  await month.click();
  await page.getByRole("button", { name: "Año anterior" }).click();
  // The years are taller: they still leave the box in sight.
  await page.getByRole("button", { name: "2025", exact: true }).click();
  const years = await page
    .getByRole("group")
    .filter({ has: cell(page, "2024") })
    .boundingBox();
  const box = await month.boundingBox();
  expect(years && box && (years.y + years.height <= box.y || years.y >= box.y + box.height)).toBe(true);
  await cell(page, "2025").click();
  await cell(page, "2025-10").click();
  await expect(month).toHaveValue("10/2025");
  await month.fill("13/2025");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Ese mes no se entiende: escribilo 12/2026.")).toBeVisible();
});

test("RF-GE-16: on the phone it opens in a sheet, without its keyboard, with a box to type", async ({
  browser,
}) => {
  const page = await (await phoneContext(browser)).newPage();
  await openCost(page, e2ePhoneToken);
  await paidOn(page).click();
  await expect(cell(page, "2026-12-16")).toBeVisible();
  await expect(paidOn(page)).not.toBeFocused();
  await expect(cell(page, "2026-12-31")).toBeInViewport({ ratio: 1 });
  const last = await cell(page, "2026-12-31").boundingBox();
  expect(last && last.height).toBeGreaterThanOrEqual(44);
  const typed = page.getByRole("textbox", { name: "Escribir la fecha" });
  await typed.fill("3/12/26");
  await expect(cell(page, "2026-12-03")).toHaveAttribute("aria-pressed", "true");
  await typed.fill("17/12/2026");
  await expect(page.getByRole("dialog").getByText("Tiene que ser hasta el 16/12/2026.").last()).toBeVisible();
  await typed.fill("3/12/26");
  await typed.press("Enter");
  await expect(calendar(page)).toHaveCount(0);
  await expect(paidOn(page)).toHaveValue("Jue 03/12/2026");
  await paidOn(page).click();
  await cell(page, "2026-12-10").click();
  await expect(paidOn(page)).toHaveValue("Jue 10/12/2026");
  await page.context().close();
});

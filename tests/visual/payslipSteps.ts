// Visual tests of Recibos de sueldo: what they do on its screens. The amounts open hidden (RF-RS-47).
import type { Page } from "@playwright/test";
import { open, type Mode } from "./open";

// With the keyboard: the mouse would leave the eye's tip in some shots.
const show = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Mostrar los importes" }).press("Enter");
  await page.getByRole("button", { name: "Ocultar los importes" }).blur();
};

const openShown = async (
  page: Page,
  path: string,
  { ready, mode = "light" }: { ready: string; mode?: Mode },
): Promise<void> => {
  await open(page, path, { mode, ready });
  await show(page);
};
// Written, and the cursor out: the window puts it in its own place a moment after it opens.
const write = async (page: Page, label: string, text: string): Promise<void> => {
  await page.getByLabel(label).fill(text);
  await page.getByLabel(label).blur();
};
const button = (page: Page, name: string): Promise<void> =>
  page.getByRole("button", { name, exact: true }).first().click();
const row = (page: Page, name: string): Promise<void> =>
  page
    .locator("div", { has: page.getByText(name, { exact: true }) })
    .last()
    .getByRole("button")
    .first()
    .click();

export const payslipSteps = { openShown, write, button, row };

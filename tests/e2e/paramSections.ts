// CU-02: a section of Parámetros, which starts folded: its row, and opening it.
import type { Locator, Page } from "@playwright/test";

export const sectionOf = (page: Page, name: string): Locator =>
  page.locator("[data-params] summary").filter({ has: page.getByText(name, { exact: true }) });

// Also folds one that is open.
export const pressSection = (page: Page, name: string): Promise<void> => sectionOf(page, name).click();

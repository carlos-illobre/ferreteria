// Visual tests (ADR-0016): compares the screen with its approved screenshot.
import { expect, test, type Locator, type Page } from "@playwright/test";

export interface ShotOptions {
  // Truly live regions (a countdown, a clock): painted over with a flat box.
  mask?: Locator[];
  // Where the mouse waits; by default in the corner, over the side menu (with large text it opens under the mouse).
  mouse?: [x: number, y: number];
}

// Compares the viewport with tests/visual/__screenshots__/<name>-<device>-<mode>.png.
// The mouse leaves first, so no hover style or tooltip (data-tip, shown after 250 ms) gets in.
export const shot = async (
  page: Page,
  name: string,
  { mask = [], mouse = [0, 0] }: ShotOptions = {},
): Promise<void> => {
  await page.mouse.move(...mouse);
  const mode = await page.evaluate(() => document.documentElement.dataset["theme"]);
  await expect(page).toHaveScreenshot(`${name}-${test.info().project.name}-${mode}.png`, {
    animations: "disabled",
    caret: "hide",
    mask,
  });
};

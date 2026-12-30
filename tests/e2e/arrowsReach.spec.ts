// RF-TE-02, RF-TE-04, RF-TE-38, CU-24: with the arrows alone, every control in sight on every screen is reached, and in a
// window of each kind.
import { expect, test } from "@playwright/test";
import { missedByArrows } from "./arrowsWalk";
import { go, screens, windows } from "./keyboardScreens";

for (const route of Object.keys(screens))
  test(`${route}: the arrows get to every control`, async ({ page }) => {
    await go(page, route);
    expect(await missedByArrows(page)).toEqual([]);
  });

for (const [route, button] of windows)
  test(`${route}, «${button}»: the arrows get to everything in the window`, async ({ page }) => {
    await go(page, route);
    await page.getByRole("button", { name: button }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").waitFor();
    expect(await missedByArrows(page)).toEqual([]);
  });

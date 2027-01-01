// docs/ux/lineamientos.md «Poco lugar»: the window a screen of 1366 × 768 has with each zoom of the browser.
import { test, type Page } from "@playwright/test";

export const zooms = [
  { zoom: "110 %", width: 1242, height: 590 },
  { zoom: "125 %", width: 1093, height: 520 },
  { zoom: "150 %", width: 911, height: 433 },
];

// The same check at 100 % and at each zoom, with the mouse away from everything.
export const atEveryZoom = async (page: Page, check: (zoom: string) => Promise<void>): Promise<void> => {
  for (const { zoom, width, height } of [{ zoom: "100 %", width: 1366, height: 768 }, ...zooms])
    await test.step(zoom, async () => {
      await page.setViewportSize({ width, height });
      await page.mouse.move(width - 2, 4);
      await check(zoom);
    });
};

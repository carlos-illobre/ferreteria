// Visual tests (ADR-0016): opens a screen ready for a screenshot.
import type { Frame, Page } from "@playwright/test";

export type Mode = "light" | "dark";

export interface OpenOptions {
  mode?: Mode;
  // Text that shows only once the screen has its data (screens render nothing until they load).
  ready?: string;
}

// The mocks' «today» (src/frontend/domain/mocks/today.ts), mid-morning in Buenos Aires.
const NOW = new Date("2026-12-11T10:00:00-03:00");

// A font loads when text using it is laid out, and font-display: block leaves that text blank until then. On a
// loaded machine the page may not be laid out yet when document.fonts.ready is asked (it answers at once, with
// nothing loading): lay it out first, so it waits for every font in use.
export const fontsIn = (where: Page | Frame): Promise<unknown> =>
  where.evaluate(() => {
    document.body.getBoundingClientRect();
    return document.fonts.ready;
  });

// Opens a screen ready for a screenshot: fixed clock, animations off with the app's own switch
// (Configuración → Animaciones, html[data-motion="off"]: nothing caught halfway, e.g. the main
// button's endless shine), the color mode the frame follows (the device's, since nothing else is
// stored), fonts in and the screen loaded.
export const open = async (
  page: Page,
  path: string,
  { mode = "light", ready }: OpenOptions = {},
): Promise<void> => {
  await page.clock.setFixedTime(NOW);
  // The app keeps its keys under the build's prefix, its folder and "|" (ui-kit/client/storage/storedValue.ts).
  await page.addInitScript(() => localStorage.setItem("/|ui-motion", "off"));
  await page.emulateMedia({ colorScheme: mode });
  await page.goto(path);
  if (ready) await page.getByText(ready).first().waitFor();
  await page.waitForLoadState("networkidle");
  await fontsIn(page);
  await page.locator(`html[data-theme="${mode}"]`).waitFor({ state: "attached" });
};

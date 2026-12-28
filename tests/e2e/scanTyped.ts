// RF-TE-14: a barcode reader that types, whatever the speed of the machine: the browser's own keys, with the page's clock
// (its timers and the time of each key) moved by hand, as long as a reader takes between two of them.
import type { Page } from "@playwright/test";
import { e2eNow } from "./e2eSession";

const betweenKeysMs = 4;

// Before the page is opened.
export const watchScans = (page: Page): Promise<void> => page.clock.install({ time: new Date(e2eNow) });

export const scan = async (page: Page, code: string): Promise<void> => {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1000);
  for (const key of [...code, "Enter"]) {
    await page.keyboard.press(key);
    await page.clock.runFor(betweenKeysMs);
  }
  await page.clock.resume();
};

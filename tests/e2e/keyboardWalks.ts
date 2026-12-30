// CU-24: the ways of going over a screen with the keyboard, as a person would, to its ends.
import { expect, type Page } from "@playwright/test";
import { missedByTab } from "./keyboardReach";

const tabUntil = async (page: Page, isThere: () => boolean): Promise<void> => {
  for (let presses = 0; presses < 400; presses += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(isThere)) return;
  }
  throw new Error("Tab never got there");
};

// Tab, from the top of the page to its end, where the browser goes back to the page itself.
export const tabThrough = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    document.body.tabIndex = -1;
    document.body.focus();
  });
  await tabUntil(page, () => document.activeElement === document.body);
};

// With a window open Tab goes round inside it: until it is back where it began, twice, since a window puts the cursor in
// its place a moment after it opens.
export const tabAround = async (page: Page): Promise<void> => {
  await page.keyboard.press("Tab");
  await page.evaluate(() => document.activeElement?.setAttribute("data-first", ""));
  const isBack = (): boolean => document.activeElement?.hasAttribute("data-first") ?? false;
  await tabUntil(page, isBack);
  await tabUntil(page, isBack);
};

// Tab gets to everything that can be clicked. Again if something arrived while it walked.
export const walkAll = async (page: Page): Promise<void> => {
  await expect(async () => {
    await tabThrough(page);
    expect(await missedByTab(page)).toEqual([]);
  }).toPass({ timeout: 25_000 });
};

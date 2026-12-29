// CU-24: the ways of going over a screen with the keyboard, as a person would, to its ends.
import { expect, type Page } from "@playwright/test";
import { missedByArrows, missedByTab } from "./keyboardReach";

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

const markedAt = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const all = [...document.querySelectorAll("[data-mark], [role=tab]")];
    return all.findIndex((one) => one.hasAttribute("data-marked"));
  });

// The same arrow until the mark stays where it is; tells whether it moved.
const press = async (page: Page, key: string): Promise<boolean> => {
  const first = await markedAt(page);
  let before = first;
  for (;;) {
    await page.keyboard.press(key);
    const now = await markedAt(page);
    if (now === before) return now !== first;
    before = now;
  }
};

// The rows, top to bottom; of a board, each column up and down, and then the next one.
const walkRows = async (page: Page): Promise<void> => {
  await press(page, "ArrowDown");
  while ((await page.locator('[data-marked][data-mark="columns"]').count()) > 0) {
    await press(page, "ArrowUp");
    await press(page, "ArrowDown");
    const at = await markedAt(page);
    await page.keyboard.press("ArrowRight");
    if ((await markedAt(page)) === at) return;
  }
};

// Every row; then the menu, with «Más», and the tabs of its section.
const walkWithArrows = async (page: Page): Promise<void> => {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await walkRows(page);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+0");
  await press(page, "ArrowUp");
  await press(page, "ArrowDown");
  await page.keyboard.press("Escape");
  if ((await page.locator("[data-tabs]").count()) === 0) return;
  await page.keyboard.press("ArrowRight");
  await press(page, "ArrowRight");
  while ((await page.locator("[data-tabs] [data-marked]").count()) > 0)
    await page.keyboard.press("ArrowLeft");
};

// Tab gets to everything that can be clicked, and the arrows to every row. Again if something arrived while it walked.
export const walkAll = async (page: Page): Promise<void> => {
  await expect(async () => {
    await tabThrough(page);
    expect(await missedByTab(page)).toEqual([]);
    await walkWithArrows(page);
    expect(await missedByArrows(page)).toEqual([]);
  }).toPass({ timeout: 25_000 });
};

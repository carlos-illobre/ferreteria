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
    const all = [...document.querySelectorAll("[data-mark], [data-tabs] [role]")];
    return all.findIndex((one) => one.hasAttribute("data-marked"));
  });

// Once; tells whether the mark moved.
const moves = async (page: Page, key: string): Promise<boolean> => {
  const before = await markedAt(page);
  await page.keyboard.press(key);
  return (await markedAt(page)) !== before;
};

// The same arrow until the mark stays where it is.
const press = async (page: Page, key: string): Promise<void> => {
  while (await moves(page, key));
};

const isOn = async (page: Page, selector: string): Promise<boolean> =>
  (await page.locator(`${selector}[data-marked]`).count()) > 0;

// A group of tabs, from the one the mark is on to its last and back to its first.
const walkTabs = async (page: Page): Promise<void> => {
  await press(page, "ArrowRight");
  const at = await page.evaluate(() => {
    const tab = document.querySelector("[data-tabs] [data-marked]");
    const all = tab?.closest("[data-tabs]")?.querySelectorAll("[role=tab], [role=radio]") ?? [];
    return [...all].filter((one) => !one.matches(":disabled")).findIndex((one) => one === tab);
  });
  for (let left = 0; left < at; left += 1) await page.keyboard.press("ArrowLeft");
};

// A board: each column to its bottom and up to its top, not past it, where the tabs above are; and then the next one.
const walkBoard = async (page: Page): Promise<void> => {
  do {
    await press(page, "ArrowDown");
    const above = await page.evaluate(() => {
      const card = document.querySelector("[data-marked]");
      return [...(card?.parentElement?.querySelectorAll("[data-mark]") ?? [])].findIndex(
        (one) => one === card,
      );
    });
    for (let left = 0; left < above; left += 1) await page.keyboard.press("ArrowUp");
  } while (await moves(page, "ArrowRight"));
};

// What the screen has from top to bottom: its tabs, each group a stop, and its rows; a board is the last of it.
const walkScreen = async (page: Page): Promise<void> => {
  await page.keyboard.press("ArrowDown");
  await press(page, "ArrowUp");
  do {
    if (await isOn(page, "[data-tabs] ")) await walkTabs(page);
    if (await isOn(page, '[data-mark="columns"]')) return walkBoard(page);
  } while (await moves(page, "ArrowDown"));
};

// All of the screen; then the menu, with «Más».
const walkWithArrows = async (page: Page): Promise<void> => {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await walkScreen(page);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Alt+0");
  await press(page, "ArrowUp");
  await press(page, "ArrowDown");
  await page.keyboard.press("Escape");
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

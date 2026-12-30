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

// The boxes there are, in the order of the page, with a mark of their own to follow them.
const nameBoxes = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const windows = [...document.querySelectorAll("[role=dialog]")].filter((one) => !one.closest("[inert]"));
    const root = windows.at(-1) ?? document;
    const written = "input:not([type=checkbox], [type=radio], [type=file], [type=button]), textarea, select";
    return [...root.querySelectorAll<HTMLInputElement>(written)]
      .filter((one) => one.checkVisibility() && !one.matches(":disabled, [inert] *, [data-own-keys] *"))
      .filter((one) => !one.readOnly || one.closest("[data-steps]"))
      .map((one, at) => (one.dataset["walk"] = `${at} ${one.getAttribute("aria-label") ?? one.id}`));
  });
const boxNow = (page: Page): Promise<string> =>
  page.evaluate(() => (document.activeElement as HTMLElement).dataset["walk"] ?? "a button");

// Without boxes, Tab gets to everything that can be clicked.
const walkAll = async (page: Page): Promise<void> => {
  if (await page.getByRole("dialog").count()) return;
  await tabThrough(page);
  expect(await missedByTab(page)).toEqual([]);
};

const toFirst = async (page: Page, boxes: string[]): Promise<void> => {
  for (let presses = 0; (await boxNow(page)) !== boxes[0] && presses <= boxes.length + 1; presses += 1)
    await page.keyboard.press("Tab");
};
const walkRound = async (page: Page, boxes: string[]): Promise<void> => {
  await toFirst(page, boxes);
  const round: string[] = [];
  for (let presses = 0; presses < boxes.length; presses += 1) {
    round.push(await boxNow(page));
    await page.keyboard.press("Tab");
  }
  expect(round).toEqual(boxes);
  if ((await boxNow(page)) === "a button") await page.keyboard.press("Tab");
  expect(await boxNow(page)).toBe(boxes[0]);
};

// Tab goes through the boxes in order, with at most one button, the main one, after the last; with none, it is the browser's
// and gets to everything. Again if something arrived while it walked.
export const walkBoxes = async (page: Page): Promise<void> => {
  await expect(async () => {
    const boxes = await nameBoxes(page);
    await (boxes.length ? walkRound(page, boxes) : walkAll(page));
  }).toPass({ timeout: 25_000 });
};

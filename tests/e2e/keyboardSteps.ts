// CU-24: what a person does with the keyboard alone, step by step.
import { expect, type Locator, type Page } from "@playwright/test";
import { arrowsTo } from "./arrowsWalk";
import { pressAfter } from "./shortcutsPage";
import { signedIn } from "./signedIn";

export const marked = (page: Page): Locator => page.locator("[data-marked]:not([inert] *)");
// A person sees what a key did before the next one: what it opened is drawn, and has taken the cursor (Overlay/useEnter).
const isDrawn = (page: Page): Promise<void> =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve))));
export const press = async (page: Page, ...keys: string[]): Promise<void> => {
  for (const key of keys) {
    await page.keyboard.press(key);
    await isDrawn(page);
  }
};

// From Vender, to the section of the letter and, inside it, so many tabs to the right.
export const goTo = async (
  page: Page,
  to: { letter: string; path: string; tabs?: number },
): Promise<void> => {
  await signedIn(page, "/sell");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  const { letter, path, tabs = 0 } = to;
  await press(page, "Alt+0", letter);
  if (tabs) {
    await expect(page.locator("[data-frame-tabs]")).toBeVisible();
    // A screen puts the cursor in its search box when it opens, and that takes the mark away: again, then.
    await expect(async () => {
      await press(page, "Escape", "Alt+0", ...Array<string>(tabs + 1).fill("ArrowRight"));
      const tab = page.locator("[data-tabs] [role=tab]").nth(tabs);
      await expect(tab).toHaveAttribute("data-marked", "", { timeout: 300 });
      await press(page, "Enter");
      await expect(page).toHaveURL(new RegExp(`${path}$`), { timeout: 1000 });
    }).toPass({ timeout: 10_000 });
  }
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
};

// Writes, and lets a moment go by: an Enter glued to the last character is a barcode reader's (RF-TE-14).
export const write = async (page: Page, text: string): Promise<void> => {
  await page.keyboard.type(text);
  await page.waitForTimeout(80);
};

// «Otras cosas», a moment after the last thing: a shortcut right after another that changed the screen is ignored.
export const openMore = async (page: Page): Promise<void> => {
  await pressAfter(page, 700, "Alt+.");
  await expect(page.getByRole("menu", { name: "Otras cosas" })).toBeVisible();
};

// ↓, from the first row, until the one with that text is marked.
export const markRow = async (page: Page, text: RegExp | string): Promise<void> => {
  await expect(page.locator("[data-mark]").filter({ hasText: text }).first()).toBeVisible();
  const row = marked(page).and(page.locator("[data-mark]")).filter({ hasText: text });
  if (!(await row.count())) await press(page, "Escape");
  for (let presses = 0; presses < 60 && !(await row.count()); presses += 1) await press(page, "ArrowDown");
  await expect(row).toBeVisible();
};

// Out of the box with the cursor, and with the arrows until it is marked. Again if something moved meanwhile.
export const arrowTo = async (page: Page, target: Locator): Promise<void> => {
  await target.waitFor();
  if (await page.locator("input:focus, textarea:focus").count()) await press(page, "Escape");
  await expect(async () => {
    await press(page, ...(await arrowsTo(page, target)));
    await expect(target).toHaveAttribute("data-marked", "", { timeout: 300 });
  }).toPass({ timeout: 15_000 });
};
export const button = (page: Page, name: RegExp | string): Locator =>
  page.getByRole("button", { name }).first();
export const pressButton = async (page: Page, name: RegExp | string): Promise<void> => {
  await arrowTo(page, button(page, name));
  await press(page, "Enter");
};

// The same arrow until what is marked says that: a person looks at where the mark goes.
export const go = async (page: Page, key: string, name: RegExp | string): Promise<void> => {
  const there = marked(page).filter({ hasText: name });
  for (let presses = 0; presses < 12 && !(await there.count()); presses += 1) await press(page, key);
  await expect(there).toBeVisible();
};

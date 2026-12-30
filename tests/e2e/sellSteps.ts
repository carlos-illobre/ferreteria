// CU-24, RF-TE-39 to RF-TE-43: what a person does in Vender with only the arrows, Enter and the words of the search.
import { expect, type Locator, type Page } from "@playwright/test";
import { go, marked, press, write } from "./keyboardSteps";
import { signedIn } from "./signedIn";
import { chargeWindow } from "./confirmCharge";

export const finder = (page: Page): Locator => page.getByPlaceholder("Buscá un producto para sumarlo");
export const lines = (page: Page): Locator => page.locator("tbody tr");
export const done = (page: Page): Locator => page.getByText(/^Cobrado ·/);

export const open = async (page: Page): Promise<void> => {
  await signedIn(page, "/sell");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
};
// The first moments of what just appeared take no Enter (RF-TE-13).
export const look = (page: Page): Promise<void> => page.waitForTimeout(650);

export const add = async (page: Page, words: string): Promise<void> => {
  const before = await lines(page).count();
  await write(page, words);
  await press(page, "Enter");
  await expect(lines(page)).toHaveCount(before + 1);
};
// The profit that is missing, if it was never sold: the first one.
export const addPriced = async (page: Page, words: string): Promise<void> => {
  await add(page, words);
  await look(page);
  if (await marked(page).filter({ hasText: "300%" }).count()) await press(page, "Enter");
  await look(page);
};
export const toPanel = async (page: Page): Promise<void> => {
  const inPanel = page.locator("aside [data-marked]");
  for (let presses = 0; presses < 6 && !(await inPanel.count()); presses += 1)
    await press(page, "ArrowRight");
  await expect(inPanel).toBeVisible();
};
export const undo = async (page: Page): Promise<void> => {
  await expect(done(page)).toBeVisible();
  await go(page, "ArrowDown", "Deshacer");
  await press(page, "Enter");
  await expect(done(page)).toHaveCount(0);
  await expect(lines(page)).toHaveCount(1);
};
// «¿Cobrar $ 95.000?», with the mark on «Cobrar»: Enter, once it was read.
export const confirmByEnter = async (page: Page): Promise<void> => {
  await expect(chargeWindow(page)).toBeVisible();
  await expect(marked(page).last()).toHaveText("Cobrar");
  await look(page);
  await press(page, "Enter");
};
export const chargeIt = async (page: Page): Promise<void> => {
  await toPanel(page);
  await go(page, "ArrowDown", /^Cobrar \$/);
  await press(page, "Enter");
  await confirmByEnter(page);
  await expect(done(page)).toBeVisible();
  await expect(lines(page)).toHaveCount(0);
  await expect(finder(page)).toBeFocused();
  await expect(marked(page)).toHaveCount(0);
};

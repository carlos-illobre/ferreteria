// docs/ux/lineamientos.md «Scroll»: going down a box to its end, tap by tap on the arrow of «more below».
import { expect, type Locator } from "@playwright/test";

// How much is left under the edge of the box of the arrow «hint», at rest: not the same twice while it still moves.
const leftUnder = async (hint: Locator): Promise<number> => {
  const left = (): Promise<number> =>
    hint.evaluate((element) => {
      const box = element.previousElementSibling as HTMLElement;
      return Math.round(box.scrollHeight - box.scrollTop - box.clientHeight);
    });
  let before = -1;
  await expect
    .poll(
      async () => {
        const was = before;
        before = await left();
        return before === was;
      },
      { intervals: [200] },
    )
    .toBe(true);
  return before;
};

// Tap by tap to the end: while more than the hint itself is left, the arrow is there and goes down.
export const goDown = async (hint: Locator): Promise<void> => {
  let left = await leftUnder(hint);
  expect(left).toBeGreaterThan(0);
  for (let taps = 0; taps < 20 && left > 80; taps += 1) {
    await hint.locator("> span").click();
    const now = await leftUnder(hint);
    expect(now).toBeLessThan(left);
    left = now;
  }
  expect(left).toBeLessThanOrEqual(80);
  await hint.evaluate((element) => element.previousElementSibling?.scrollBy(0, 200));
  await expect(hint).toBeHidden();
};

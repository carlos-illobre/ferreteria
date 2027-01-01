// Puts something in the middle of what its box shows, always at the same place: again until it stays there, for the room that «more
// below» leaves at the foot of the box is loaded apart, and may come after.
import type { Locator } from "@playwright/test";

export const centre = (what: Locator): Promise<void> =>
  what.evaluate(async (one) => {
    const topNow = (): number => one.getBoundingClientRect().top;
    let [top, times] = [NaN, 0];
    while (times < 3) {
      one.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise((done) => setTimeout(done, 150));
      times = topNow() === top ? times + 1 : 0;
      top = topNow();
    }
  });

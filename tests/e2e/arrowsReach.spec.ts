// RF-TE-04, RF-TE-38, CU-24: with the arrows alone, every control in sight on every screen is reached. The module itself says
// where each arrow goes from each one; whatever none of them gets to is told by its name.
import { expect, type Page, test } from "@playwright/test";
import { build, type Rollup } from "vite";
import { go, screens } from "./keyboardScreens";

let script = "";
test.beforeAll(async () => {
  const entry = "src/modules/keyboard-navigation/client/zones.ts";
  const built = (await build({
    configFile: false,
    logLevel: "error",
    build: { write: false, lib: { entry, formats: ["iife"], name: "zones" } },
  })) as Rollup.RollupOutput[];
  script = built[0]?.output[0].code ?? "";
});

type NextMark = (key: string, now: HTMLElement | null) => HTMLElement | undefined;

// Where things are drawn once they stop coming in.
const isStill = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    const ends = document.getAnimations().filter((one) => one.effect?.getTiming().iterations !== Infinity);
    await Promise.allSettled(ends.map((one) => one.finished));
  });

const missed = async (page: Page): Promise<string[]> => {
  await isStill(page);
  await page.evaluate(`${script}; window.zones = zones;`);
  return page.evaluate(() => {
    const { nextMark } = (window as unknown as { zones: { nextMark: NextMark } }).zones;
    // With the mark there or, in a box, the cursor: what each arrow gets to.
    const from = (one: HTMLElement | null): HTMLElement[] => {
      (document.activeElement as HTMLElement).blur();
      one?.scrollIntoView({ block: "nearest" });
      const isBox = one?.matches("input:not([type=checkbox]), textarea") === true;
      if (isBox) one.focus();
      const next = ["Up", "Down", "Left", "Right"].map((way) => nextMark(`Arrow${way}`, isBox ? null : one));
      return next.filter((each) => each !== undefined);
    };
    const reached = new Set(from(null));
    // A set takes in its own walk what is added meanwhile.
    for (const one of reached) from(one).forEach((next) => reached.add(next));
    const controls = "a[href], button, input, select, textarea, summary, [role=button], [data-mark]";
    // What a row has is also in what it opens; of a quantity, its box is enough.
    const elsewhere = `[data-mark-whole] *, [data-mark] [data-mark-main], [data-steps] button, [data-own-keys] *,
      [inert] *, :disabled`;
    return [...document.querySelectorAll<HTMLElement>(controls)]
      .filter((one) => one.checkVisibility() && !one.matches(elsewhere) && !reached.has(one))
      .map((one) => `<${one.tagName.toLowerCase()}> ${one.getAttribute("aria-label") ?? one.innerText}`)
      .map((name) => name.replace(/\s+/g, " ").slice(0, 90));
  });
};

for (const route of Object.keys(screens))
  test(`${route}: the arrows get to every control`, async ({ page }) => {
    await go(page, route);
    expect(await missed(page)).toEqual([]);
  });

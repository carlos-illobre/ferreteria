// RF-TE-04, RF-TE-38: what the arrows never get to on the page that is open.
import type { Locator, Page } from "@playwright/test";
import { build, type Rollup } from "vite";

// The module's own code, built once for each worker.
let built: Promise<string> | null = null;
const buildZones = async (): Promise<string> => {
  const entry = "src/modules/keyboard-navigation/client/zones.ts";
  const [first] = (await build({
    configFile: false,
    logLevel: "error",
    build: { write: false, lib: { entry, formats: ["iife"], name: "zones" } },
  })) as Rollup.RollupOutput[];
  return first?.output[0].code ?? "";
};
const zonesScript = (): Promise<string> => (built ??= buildZones());

type NextMark = (key: string, now: HTMLElement | null) => HTMLElement | undefined;

// Where things are drawn once they stop coming in.
const isStill = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    const ends = document.getAnimations().filter((one) => one.effect?.getTiming().iterations !== Infinity);
    await Promise.allSettled(ends.map((one) => one.finished));
  });

const withZones = async (page: Page): Promise<void> => {
  await isStill(page);
  await page.evaluate(`${await zonesScript()}; window.zones = zones;`);
};

// The fewest arrows that take the mark there from where it is now.
export const arrowsTo = async (page: Page, target: Locator): Promise<string[]> => {
  await withZones(page);
  return target.evaluate((there) => {
    const { nextMark } = (window as unknown as { zones: { nextMark: NextMark } }).zones;
    const now = [...document.querySelectorAll<HTMLElement>("[data-marked]:not([inert] *)")].at(-1) ?? null;
    const paths = new Map<HTMLElement | null, string[]>([[now, []]]);
    const goOn = (one: HTMLElement | null, path: string[]): void => {
      one?.scrollIntoView({ block: "nearest" });
      for (const key of ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"]) {
        const next = nextMark(key, one);
        if (next && !paths.has(next)) paths.set(next, [...path, key]);
      }
    };
    // A map takes in its own walk what is added meanwhile.
    for (const [one, path] of paths) {
      if (one === there) return path;
      goOn(one, path);
    }
    throw new Error("The arrows never get there");
  });
};

// With the arrows alone: the module itself says where each arrow goes from each control; whatever none of them gets to, by its
// name. With a window open, only what is in it.
export const missedByArrows = async (page: Page): Promise<string[]> => {
  await withZones(page);
  return page.evaluate(() => {
    const { nextMark } = (window as unknown as { zones: { nextMark: NextMark } }).zones;
    // With the mark there: what each arrow gets to.
    const from = (one: HTMLElement | null): HTMLElement[] => {
      (document.activeElement as HTMLElement).blur();
      one?.scrollIntoView({ block: "nearest" });
      const next = ["Up", "Down", "Left", "Right"].map((way) => nextMark(`Arrow${way}`, one));
      return next.filter((each) => each !== undefined);
    };
    const reached = new Set(from(null));
    // A set takes in its own walk what is added meanwhile.
    for (const one of reached) from(one).forEach((next) => reached.add(next));
    const controls = "a[href], button, input, select, textarea, summary, [role=button], [data-mark]";
    // What a row has is also in what it opens; of a quantity, its box is enough.
    const elsewhere = `[data-mark-whole] *, [data-mark] [data-mark-main], [data-steps] button, [data-own-keys] *,
      [inert] *, :disabled`;
    const windows = [...document.querySelectorAll("[role=dialog]")].filter((one) => !one.closest("[inert]"));
    return [...(windows.at(-1) ?? document).querySelectorAll<HTMLElement>(controls)]
      .filter((one) => one.checkVisibility() && !one.matches(elsewhere) && !reached.has(one))
      .map((one) => `<${one.tagName.toLowerCase()}> ${one.getAttribute("aria-label") ?? one.innerText}`)
      .map((name) => name.replace(/\s+/g, " ").slice(0, 90));
  });
};

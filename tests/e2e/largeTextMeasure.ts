// RF-CF-28: what «Letra grande» promises, measured on the page: no text under the minimum, none cut or out of its box, and no
// horizontal bar.
import { expect, type Page } from "@playwright/test";

const smallest = 16;

// In the page: what is on it, and what holds text of its own.
const watchTexts = (): void => {
  const isShown = (one: Element): boolean => {
    const { width, height } = one.getBoundingClientRect();
    const isSeen = one.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return isSeen && Math.min(width, height) > 2 && !one.closest("svg, option, iframe, [role=grid]");
  };
  const hasText = (one: Element): boolean =>
    [...one.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  const textBox = (one: Element): DOMRect => {
    const range = document.createRange();
    range.selectNodeContents(one);
    return range.getBoundingClientRect();
  };
  const hides = (box: Element): boolean => getComputedStyle(box).overflowX !== "visible";
  // Its button, or the first box around it that hides what does not fit.
  const holderOf = (one: Element): Element | null => {
    if (one === document.body || hides(one) || one.matches("button, a")) return one;
    return one.parentElement && holderOf(one.parentElement);
  };
  const isCut = (one: Element): boolean => {
    const text = textBox(one);
    const holder = (holderOf(one) ?? document.body).getBoundingClientRect();
    return text.left < holder.left - 2 || text.right > holder.right + 2;
  };
  const hasBar = (one: Element): boolean =>
    /auto|scroll/.test(getComputedStyle(one).overflowX) && one.scrollWidth > one.clientWidth + 1;
  const shown = (): Element[] => [...document.querySelectorAll("body *")].filter(isShown);
  Object.assign(window, { texts: { shown, hasText, isCut, hasBar } });
};

type Test = (one: Element) => boolean;
interface Texts {
  shown: () => Element[];
  hasText: Test;
  isCut: Test;
  hasBar: Test;
}

const unreadable = async (page: Page): Promise<string[]> => {
  await page.evaluate(watchTexts);
  return page.evaluate((min) => {
    const { shown, hasText, isCut, hasBar } = (window as unknown as { texts: Texts }).texts;
    const all = shown();
    const texts = all.filter(hasText);
    const said = (what: string, found: Element[]): string[] =>
      found.map((one) => `${what}: «${(one.textContent ?? "").trim().slice(0, 50)}» (${one.className})`);
    return [
      ...said(
        "chica",
        texts.filter((one) => parseFloat(getComputedStyle(one).fontSize) < min),
      ),
      ...said("cortada", texts.filter(isCut)),
      ...said("barra horizontal", all.filter(hasBar)),
    ];
  }, smallest);
};

// Asked again until the cards have come in.
export const expectReadable = (page: Page): Promise<void> =>
  expect.poll(() => unreadable(page), { timeout: 8000 }).toEqual([]);

const readSizes = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll("#app *")].map((one) => {
      const { fontSize, lineHeight, color } = getComputedStyle(one);
      const { x, y, width, height } = one.getBoundingClientRect();
      return [one.tagName, fontSize, lineHeight, color, ...[x, y, width, height].map(Math.round)].join(" ");
    }),
  );

// The size and the place of everything on the page once nothing moves, to compare the ordinary look with itself.
export const sizesOf = async (page: Page): Promise<string[]> => {
  let last = "";
  await expect
    .poll(
      async () => {
        const before = last;
        last = (await readSizes(page)).join("\n");
        return last !== "" && last === before;
      },
      { intervals: [300] },
    )
    .toBe(true);
  return last.split("\n");
};

// The account's choice, whatever other tests save for it.
export const inLargeText = (page: Page): Promise<unknown> => {
  const look = { isMotionOn: false, palette: "lavender", colorMode: "light", isLargeText: true };
  return page.route("**/api/settings/preferences", (asked) => asked.fulfill({ json: look }));
};

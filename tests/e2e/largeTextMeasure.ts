// RF-CF-28: what «Letra grande» promises, measured on the page: no text under the minimum, none cut or out of its box, and no
// horizontal bar. The ordinary look, in a narrow window, promises the same but the minimum and the names that end in «…».
import { expect, type Page } from "@playwright/test";

interface Asked {
  smallest: number;
  mayShorten: boolean;
}
const large: Asked = { smallest: 16, mayShorten: false };
const ordinary: Asked = { smallest: 0, mayShorten: true };

// In the page: what is on it, and what holds text of its own.
const watchTexts = (): void => {
  const isShown = (one: Element): boolean => {
    const { width, height } = one.getBoundingClientRect();
    if (!one.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    return Math.min(width, height) > 2 && !one.closest("svg, option, iframe, [role=grid]");
  };
  const hasText = (one: Element): boolean =>
    [...one.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  const hides = (box: Element): boolean => getComputedStyle(box).overflowX !== "visible";
  const textBox = (one: Element): DOMRect => {
    const range = document.createRange();
    range.selectNodeContents(one);
    return range.getBoundingClientRect();
  };
  // Its button, or the first box around it that hides what does not fit.
  const holderOf = (one: Element, own: string): Element | null => {
    if (one === document.body || hides(one) || one.matches(own)) return one;
    return one.parentElement && holderOf(one.parentElement, own);
  };
  const roomOf = (one: Element, own: string): DOMRect =>
    (holderOf(one, own) ?? document.body).getBoundingClientRect();
  // Its button itself, cut by the box around it or by the window.
  const isOut = (one: Element): boolean => {
    const button = one.closest("button, a");
    if (!button?.parentElement) return false;
    const { left, right } = button.getBoundingClientRect();
    const room = roomOf(button.parentElement, "body");
    return left < room.left - 2 || right > Math.min(room.right, innerWidth) + 2;
  };
  const isCut = (one: Element): boolean => {
    const text = textBox(one);
    const holder = roomOf(one, "button, a");
    return text.left < holder.left - 2 || text.right > holder.right + 2 || isOut(one);
  };
  const isShortened = (one: Element): boolean => {
    const { textOverflow, webkitLineClamp } = getComputedStyle(one);
    return textOverflow === "ellipsis" || webkitLineClamp !== "none";
  };
  const shown = (): Element[] => [...document.querySelectorAll("body *")].filter(isShown);
  Object.assign(window, { texts: { shown, hasText, isCut, isShortened } });
};

const watchBars = (): void => {
  const hasBar = (one: Element): boolean =>
    /auto|scroll/.test(getComputedStyle(one).overflowX) && one.scrollWidth > one.clientWidth + 1;
  Object.assign((window as unknown as { texts: Texts }).texts, { hasBar });
};

type Test = (one: Element) => boolean;
interface Texts {
  shown: () => Element[];
  hasText: Test;
  isCut: Test;
  isShortened: Test;
  hasBar: Test;
}

const unreadable = async (page: Page, asked: Asked): Promise<string[]> => {
  await page.evaluate(watchTexts);
  await page.evaluate(watchBars);
  return page.evaluate(({ smallest, mayShorten }) => {
    const { shown, hasText, isCut, isShortened, hasBar } = (window as unknown as { texts: Texts }).texts;
    const all = shown();
    const texts = all.filter(hasText);
    const said = (what: string, found: Element[]): string[] =>
      found.map((one) => `${what}: «${(one.textContent ?? "").trim().slice(0, 50)}» (${one.className})`);
    return [
      ...said(
        "chica",
        texts.filter((one) => parseFloat(getComputedStyle(one).fontSize) < smallest),
      ),
      ...said(
        "cortada",
        texts.filter((one) => isCut(one) && !(mayShorten && isShortened(one))),
      ),
      ...said("barra horizontal", all.filter(hasBar)),
    ];
  }, asked);
};

// Asked again until the cards have come in.
export const expectReadable = (page: Page, asked = large): Promise<void> =>
  expect.poll(() => unreadable(page, asked), { timeout: 8000 }).toEqual([]);
export const expectWhole = (page: Page): Promise<void> => expectReadable(page, ordinary);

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

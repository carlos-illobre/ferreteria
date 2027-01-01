// RF-CF-28: the rest of what «Letra grande» promises, measured on the page: nothing ends in «…», nothing is written over
// something else, and what a card hides can be scrolled to.
import { expect, type Page } from "@playwright/test";

interface Placed {
  one: Element;
  box: DOMRect;
}

// In the page: the texts on it, and what hides them.
const watchReach = (): void => {
  const ownText = (one: Element): ChildNode[] =>
    [...one.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  const isShown = (one: Element): boolean => {
    const { width, height } = one.getBoundingClientRect();
    if (!one.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    return Math.min(width, height) > 2 && !one.closest("svg, option, iframe, h1, [role=grid]");
  };
  const textBox = (one: Element): DOMRect => {
    const range = document.createRange();
    ownText(one).forEach((node, at) => (at ? range.setEndAfter(node) : range.selectNode(node)));
    return range.getBoundingClientRect();
  };
  const mayShorten = (one: Element): boolean => {
    const { textOverflow, webkitLineClamp } = getComputedStyle(one);
    return textOverflow === "ellipsis" || webkitLineClamp !== "none";
  };
  const isShortened = (one: Element): boolean => {
    if (!mayShorten(one)) return false;
    return one.scrollWidth > one.clientWidth + 1 || one.scrollHeight > one.clientHeight + 3;
  };
  const scrolls = (box: Element): boolean =>
    /auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight;
  // It and what is around it, up to what scrolls.
  const fixedAround = (one: Element | null): Element[] =>
    one && !scrolls(one) ? [one, ...fixedAround(one.parentElement)] : [];
  const hides = (box: Element): boolean => getComputedStyle(box).overflowY !== "visible";
  // Under the edge of a box that hides it before anything around it scrolls.
  const isBuried = (one: Element): boolean =>
    fixedAround(one).some(
      (box) => hides(box) && textBox(one).bottom > box.getBoundingClientRect().bottom + 3,
    );
  const texts = (): Element[] =>
    [...document.querySelectorAll("body *")].filter((one) => ownText(one).length > 0 && isShown(one));
  Object.assign(window, { reach: { textBox, hides, isShortened, isBuried, texts } });
};

const watchPiled = (): void => {
  const { textBox, hides, texts } = (window as unknown as { reach: Reach }).reach;
  // Where it is seen: what its scrolled cards leave of it.
  const seenBox = (one: Element): DOMRect => {
    const left = { top: textBox(one).top, bottom: textBox(one).bottom };
    for (let box = one.parentElement; box; box = box.parentElement) {
      if (!hides(box)) continue;
      const { top, bottom } = box.getBoundingClientRect();
      Object.assign(left, { top: Math.max(left.top, top), bottom: Math.min(left.bottom, bottom) });
    }
    const { x, width } = textBox(one);
    return new DOMRect(x, left.top, width, Math.max(0, left.bottom - left.top));
  };
  // What is really seen there: neither scrolled out of its card nor under a balloon.
  const isSeen = ({ one, box }: Placed): boolean => {
    const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return top !== null && (one.contains(top) || top.contains(one));
  };
  const isOver = (a: Placed, b: Placed): boolean => {
    if (a.one.contains(b.one) || b.one.contains(a.one)) return false;
    const width = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
    const height = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
    return width > 2 && height > Math.min(a.box.height, b.box.height) * 0.4;
  };
  const piled = (): Element[] => {
    const seen = texts()
      .map((one) => ({ one, box: seenBox(one) }))
      .filter(isSeen);
    return seen.filter((a) => seen.some((b) => a !== b && isOver(a, b))).map(({ one }) => one);
  };
  Object.assign((window as unknown as { reach: Reach }).reach, { piled });
};

interface Reach {
  textBox: (one: Element) => DOMRect;
  hides: (box: Element) => boolean;
  texts: () => Element[];
  isShortened: (one: Element) => boolean;
  isBuried: (one: Element) => boolean;
  piled: () => Element[];
}

const outOfReach = async (page: Page): Promise<string[]> => {
  await page.evaluate(watchReach);
  await page.evaluate(watchPiled);
  return page.evaluate(() => {
    const { texts, isShortened, isBuried, piled } = (window as unknown as { reach: Reach }).reach;
    const said = (what: string, found: Element[]): string[] =>
      found.map((one) => `${what}: «${(one.textContent ?? "").trim().slice(0, 50)}» (${one.className})`);
    return [
      ...said(
        "con puntos",
        texts().filter((one) => isShortened(one)),
      ),
      ...said(
        "tapada",
        texts().filter((one) => isBuried(one)),
      ),
      ...said("encimada", piled()),
    ];
  });
};

// Asked again until the cards have come in.
export const expectReachable = (page: Page): Promise<void> =>
  expect.poll(() => outOfReach(page), { timeout: 8000 }).toEqual([]);

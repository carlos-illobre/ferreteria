// The phone's pill of columns (CU-03, CU-17 on the phone, ADR-0009): its selection sits under the column shown,
// also between two tabs while swiping, and the pill scrolls to keep it centred. Vitest runs in Node.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import styles from "./BoardTabs.module.css";
import { el, fakePage, motionOff, type Page, type PageElement } from "./boardPageFixtures";
import { placeInk, transitionOf } from "./placeInk";

let page: Page;
beforeEach(() => (page = fakePage()));
afterEach(() => vi.unstubAllGlobals());

// Five tabs of 100 px but the 2nd (60 px), in a pill 200 px wide.
const pill = (): { box: PageElement; strip: PageElement; ink: PageElement } => {
  const ink = el("span", { "data-ink": "" });
  const tabs = [0, 1, 2, 3, 4].map((i) => {
    const tab = el("button", { "data-tab": `c${i}` });
    Object.assign(tab, { offsetLeft: i * 100, offsetWidth: i === 1 ? 60 : 100 });
    return tab;
  });
  const strip = el("div", {}, ink, ...tabs);
  strip.scrollWidth = 500;
  const box = el("div", {}, strip);
  box.clientWidth = 200;
  return { box, strip, ink };
};

describe("placeInk", () => {
  it("CU-03: the selection sits under the column shown, the pill scrolls to centre it and fades its edges", () => {
    const { box, strip, ink } = pill();
    placeInk(strip, 2, false);
    expect(ink.style).toEqual({ transition: "", width: "100px", transform: "translateX(200px)" });
    expect(strip.style["transform"]).toBe("translateX(-150px)");
    expect([
      box.classList.contains(styles["fadeL"] ?? ""),
      box.classList.contains(styles["fadeR"] ?? ""),
    ]).toEqual([true, true]);
    placeInk(strip, 0, false);
    expect(strip.style["transform"]).toBe("translateX(0px)");
    expect(box.classList.contains(styles["fadeL"] ?? "")).toBe(false);
    placeInk(strip, 9, false);
    expect(strip.style["transform"]).toBe("translateX(-300px)");
    expect(box.classList.contains(styles["fadeR"] ?? "")).toBe(false);
  });

  it("CU-17: while swiping, the selection is between two tabs", () => {
    const { strip, ink } = pill();
    placeInk(strip, 1.5, true);
    expect(ink.style).toEqual({ transition: "none", width: "80px", transform: "translateX(150px)" });
  });

  it("ADR-0009: a pill without its parts, or not yet in the page, is left alone", () => {
    placeInk(null, 1, false);
    const bare = el("div", {}, el("span", { "data-ink": "" }));
    placeInk(bare, 1, false);
    expect(bare.style).toEqual({});
    const { strip, ink } = pill();
    strip.remove();
    placeInk(strip, 1, false);
    expect([ink.style["width"], strip.style["transform"]]).toEqual(["60px", undefined]);
  });

  it("ADR-0014: no transition for an instant change or with the animations off", () => {
    expect([transitionOf(false, "x 1s"), transitionOf(true, "x 1s")]).toEqual(["x 1s", "none"]);
    motionOff(page);
    expect(transitionOf(false, "x 1s")).toBe("none");
  });
});

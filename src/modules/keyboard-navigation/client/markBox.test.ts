// RF-TE-05, RF-TE-11 (ADR-0058 §2, §4)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, press, host, tabsHtml, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

// It draws once in the frame after a change.
const drawn = async (): Promise<void> => {
  await seen();
  await new Promise((resolve) => requestAnimationFrame(resolve));
};
const boxes = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("[data-mark-box]")];
const box = (): CSSStyleDeclaration => (boxes()[0] as HTMLElement).style;
const at = (id: string, x: number, y: number): void => {
  byId(id).getBoundingClientRect = () => new DOMRect(x, y, 100, 20);
};
const list = '<div id="list"><p id="a" data-mark>A</p><p id="b" data-mark>B</p></div>';

describe("the frame over what is marked", () => {
  it("is one, glides to the next and goes with the mark", () => {
    draw(list);
    at("a", 10, 20);
    at("b", 10, 40);
    press("ArrowDown");
    const [first] = boxes();
    expect([box().left, box().top, box().width, box().height]).toEqual(["10px", "20px", "100px", "20px"]);
    press("ArrowDown");
    expect(boxes()).toEqual([first]);
    expect(box().top).toBe("40px");
    press("Escape");
    expect(boxes()).toEqual([]);
  });

  it("goes out as far as --mark-gap says", () => {
    draw(list);
    at("a", 10, 20);
    byId("a").style.setProperty("--mark-gap", "3px");
    press("ArrowDown");
    expect([box().left, box().width]).toEqual(["7px", "106px"]);
  });

  it("goes around all of a box that has more in its border; a button in it, alone", () => {
    draw('<label id="field" data-field><input id="price" /><button id="clear">x</button></label>');
    at("field", 10, 20);
    at("price", 30, 20);
    at("clear", 90, 20);
    press("ArrowDown");
    expect(box().left).toBe("10px");
    press("ArrowRight");
    expect(box().left).toBe("90px");
  });

  it("has its point at the top on a tab", () => {
    draw(tabsHtml);
    press("ArrowLeft");
    expect(boxes()[0]?.dataset["markBox"]).toBe("top");
  });

  it("follows it when the page scrolls or changes, and is cut where its list is", async () => {
    draw(list);
    at("a", 10, 20);
    byId("list").style.overflowY = "auto";
    byId("list").getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
    press("ArrowDown");
    expect(box().clipPath).toBe("inset(0px 0px 0px 0px)");
    at("a", 10, 90);
    dispatchEvent(new Event("scroll"));
    await drawn();
    expect([box().top, box().clipPath]).toEqual(["90px", "inset(0px 0px 10px 0px)"]);
    at("a", 10, 50);
    byId("list").prepend(document.createElement("p"));
    await drawn();
    expect(box().top).toBe("50px");
  });

  it("follows it when a class moves it, with no animation", async () => {
    draw(list);
    at("a", 10, 28);
    press("ArrowDown");
    at("a", 10, 20);
    byId("list").classList.add("isIn");
    await drawn();
    expect(box().top).toBe("20px");
  });

  it("at the edge of its list, its gap shows whole", () => {
    draw(list);
    at("a", 0, 0);
    byId("a").style.setProperty("--mark-gap", "3px");
    byId("list").style.overflowY = "auto";
    byId("list").getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    press("ArrowDown");
    expect(box().clipPath).toBe("inset(0px 0px 0px 0px)");
  });

  it("RF-TE-10: what was marked behind a menu still shows, and the menu's goes over it", async () => {
    draw(list);
    press("ArrowDown");
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div role="menu" id="menu" style="z-index: 60"><p id="c" data-mark>C</p></div>',
    );
    await drawn();
    expect(boxes().map(({ style }) => style.zIndex)).toEqual(["", "61"]);
    byId("menu").remove();
    await drawn();
    expect(boxes()).toHaveLength(1);
  });

  it("stopped, nothing stays drawn", async () => {
    draw(`${list}<div role="menu"><p data-mark>C</p></div>`);
    press("ArrowDown");
    byId("a").setAttribute("data-marked", "");
    dispatchEvent(new Event("resize"));
    await drawn();
    expect(boxes()).toHaveLength(2);
    navigation.stop();
    expect(boxes()).toEqual([]);
  });
});

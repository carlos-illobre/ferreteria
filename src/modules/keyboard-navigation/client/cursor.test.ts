// RF-TE-03, RF-TE-07 (CU-24, ADR-0058 §2): the arrows go over the boxes and the cursor goes
// into one only with Enter or Tab.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, formHtml, host, markedId, press } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  draw(formHtml);
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

const cursor = (): string => document.activeElement?.id ?? "";
const selected = (id: string): string => {
  const { value, selectionStart, selectionEnd } = byId<HTMLInputElement>(id);
  return value.slice(selectionStart ?? 0, selectionEnd ?? 0);
};
const down = (times: number): void => {
  for (let at = 0; at < times; at += 1) press("ArrowDown");
};

describe("RF-TE-03: the arrows go over the boxes and the cursor stays out", () => {
  it("one after the other, as over anything else", () => {
    const walked = [1, 2, 3, 4, 5].map(() => (down(1), markedId()));
    expect(walked).toEqual(["one", "price", "many", "note", "save"]);
    expect(cursor()).toBe("");
  });

  it.each(["Enter", "Tab"])("%s goes into the marked one, with its content selected", (key) => {
    down(2);
    expect(press(key).defaultPrevented).toBe(true);
    expect([cursor(), markedId(), selected("price")]).toEqual(["price", undefined, "100"]);
  });

  it("in a text of several lines, nothing is selected, as with Tab", () => {
    down(4);
    press("Enter");
    expect([cursor(), selected("note")]).toEqual(["note", ""]);
  });

  it.each([
    '<button id="drawing" data-own-keys>Drawing</button>',
    '<p data-mark data-own-keys tabindex="-1"><button id="drawing" tabindex="0">Drawing</button></p>',
  ])("Enter goes into what has its own keys: %s", (html) => {
    byId("save").insertAdjacentHTML("afterend", html);
    down(6);
    press("Enter");
    expect([cursor(), markedId()]).toEqual(["drawing", undefined]);
  });
});

describe("RF-TE-07: inside a box the arrows are the text's", () => {
  it.each(["price", "note"])("in «%s», the four", (id) => {
    byId(id).focus();
    for (const way of ["Up", "Down", "Left", "Right"])
      expect(press(`Arrow${way}`).defaultPrevented).toBe(false);
    expect(markedId()).toBeUndefined();
  });

  it("from a search box, ↓ goes to its rows and the cursor stays, writing; ↑ comes back to it", () => {
    byId("find").focus();
    down(1);
    expect([cursor(), markedId()]).toEqual(["find", "one"]);
    press("ArrowUp");
    expect([cursor(), markedId()]).toEqual(["find", "find"]);
    // The cursor is there already: Tab goes on.
    press("Tab");
    expect(cursor()).toBe("price");
  });

  it("from a quantity, ↑ and ↓ go on; over another box, the cursor leaves it, and nothing is written there", () => {
    byId("many").focus();
    press("ArrowUp");
    expect([cursor(), markedId()]).toEqual(["", "price"]);
  });

  it("the cursor stays in the search box over any other", () => {
    byId("find").focus();
    down(2);
    expect([cursor(), markedId()]).toEqual(["find", "price"]);
  });
});

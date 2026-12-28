// RF-TE-04, RF-TE-05, RF-TE-10 (CU-24 part A, ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, markedId, menuHtml, press, rowsHtml, tabsHtml, say } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation({ isOn: () => true, say });
});
afterEach(() => navigation.stop());

// Presses each key and says what was marked after it.
const walk = (...keys: string[]): (string | undefined)[] =>
  keys.map((key) => {
    press(`Arrow${key}`);
    return markedId();
  });

describe("RF-TE-05: menu, tabs and rows", () => {
  it("↑ and ↓ walk the rows and stop at the ends", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Down", "Down", "Down", "Up", "Up")).toEqual(["one", "two", "two", "one", "one"]);
  });

  it("without a mark, ↑ starts at the last row", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Up")).toEqual(["two"]);
  });

  it("← goes to the open tab and, past the first, to the open section; → comes back", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Left", "Left", "Up", "Left")).toEqual(["later", "today", "today", "tasks"]);
    expect(walk("Up", "Up", "Left", "Down", "Right")).toEqual(["notes", "notes", "notes", "tasks", "later"]);
    expect(walk("Right", "Down")).toEqual(["later", "one"]);
  });

  it("from a row, ← and → go to the menu", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Down", "Left")).toEqual(["one", "tasks"]);
    press("Escape");
    expect(walk("Down", "Right")).toEqual(["one", "tasks"]);
  });

  it("without tabs, the menu and the rows are side by side", () => {
    draw(menuHtml + rowsHtml);
    expect(walk("Right", "Right")).toEqual(["tasks", "one"]);
  });

  it("with no section open, the menu starts at its first", () => {
    draw(menuHtml.replace('aria-current="true"', 'aria-current="false"'));
    expect(walk("Left")).toEqual(["notes"]);
  });
});

describe("RF-TE-04: what it stops at", () => {
  it("never at a button, nor at what is off, hidden or inert", () => {
    draw(`<button id="pay">Pay</button>
      <button id="off" data-mark disabled>Off</button>
      <p id="hidden" data-mark style="display: none">Hidden</p>
      <div inert><p id="inert" data-mark>Inert</p></div>
      <p id="last" data-mark>Last</p>`);
    expect(walk("Down", "Down")).toEqual(["last", "last"]);
  });
});

describe("RF-TE-10: with a window open", () => {
  const dialog = '<div role="dialog"><p id="a" data-mark>A</p><p id="b" data-mark>B</p></div>';

  it("only what is inside it can be marked, and ← and → do nothing", () => {
    draw(menuHtml + rowsHtml + dialog);
    expect(walk("Left", "Down", "Down", "Right", "Up")).toEqual([undefined, "a", "b", "b", "a"]);
  });

  it("what was marked behind it does not get Enter, and is still marked when it closes", () => {
    const clicks = draw(menuHtml + rowsHtml);
    press("ArrowDown");
    document.body.insertAdjacentHTML("beforeend", '<div role="dialog" id="w">Nothing to mark</div>');
    expect(navigation.marked()).toBeNull();
    press("Enter");
    expect(clicks).toEqual([]);
    byId("w").remove();
    expect(navigation.marked()?.id).toBe("one");
  });
});

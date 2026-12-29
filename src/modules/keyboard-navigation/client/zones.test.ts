// RF-TE-04, RF-TE-05, RF-TE-10 (CU-24 part A, ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, markedId, menuHtml, press, rowsHtml, tabsHtml, host, viewsHtml } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation(host);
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
    draw(menuHtml + rowsHtml);
    expect(walk("Down", "Down", "Down", "Up", "Up")).toEqual(["one", "two", "two", "one", "one"]);
  });

  it("↑ from the first row goes back to the open tab, and stays there", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Down", "Up", "Up", "Down")).toEqual(["one", "later", "later", "one"]);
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

describe("RF-TE-04, RF-TE-05: tabs inside a screen", () => {
  it("↓ from the section's tabs goes to the open one, and on to its rows; ↑ comes back", () => {
    draw(menuHtml + tabsHtml + viewsHtml + rowsHtml);
    expect(walk("Left", "Down", "Down", "Up", "Up")).toEqual(["later", "paid", "one", "paid", "later"]);
  });

  it("← and → walk them; from the first, ← goes to the section's tabs", () => {
    draw(menuHtml + tabsHtml + viewsHtml + rowsHtml);
    expect(walk("Left", "Down", "Right", "Left", "Left")).toEqual(["later", "paid", "paid", "owed", "later"]);
  });

  it("with no tabs in the section, they are beside the menu, also after a row", () => {
    draw(menuHtml + rowsHtml + viewsHtml);
    expect(walk("Left", "Right", "Left", "Left")).toEqual(["tasks", "paid", "owed", "tasks"]);
  });

  it("with nothing marked, → goes into them", () => {
    draw(menuHtml + rowsHtml + viewsHtml);
    expect(walk("Right")).toEqual(["paid"]);
  });

  it("two groups are walked from one to the other", () => {
    draw(menuHtml + viewsHtml + viewsHtml.replaceAll('id="', 'id="other-'));
    expect(walk("Down", "Down", "Down", "Left", "Up")).toEqual([
      "paid",
      "other-paid",
      "other-paid",
      "other-owed",
      "paid",
    ]);
  });

  it("from a search box, ↓ goes straight to the rows", () => {
    draw(menuHtml + viewsHtml + rowsHtml);
    byId("find").focus();
    expect(walk("Down", "Up")).toEqual(["one", "paid"]);
  });

  it("a group with everything off is passed over", () => {
    draw(tabsHtml + viewsHtml.replaceAll("role=", "disabled role=") + rowsHtml);
    expect(walk("Left", "Down")).toEqual(["later", "one"]);
  });

  it("Enter chooses it, and the mark stays", () => {
    const clicks = draw(menuHtml + viewsHtml + rowsHtml);
    walk("Left", "Right", "Left");
    press("Enter");
    expect(clicks).toEqual(["owed"]);
    expect(markedId()).toBe("owed");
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

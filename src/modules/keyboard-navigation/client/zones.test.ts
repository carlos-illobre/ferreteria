// RF-TE-04, RF-TE-05, RF-TE-10 (CU-24, ADR-0058 §2)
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

describe("RF-TE-05: from one line of the screen to the next", () => {
  it("↑ and ↓ stop at every control, one after the other, and stay at the ends", () => {
    draw(menuHtml + rowsHtml);
    expect(walk("Down", "Down", "Down", "Down", "Up", "Up")).toEqual([
      "one",
      "two",
      "pay",
      "pay",
      "two",
      "one",
    ]);
  });

  it("without a mark, ↑ starts at the last row", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Up")).toEqual(["two"]);
  });

  it("a box is one more stop, where the cursor does not go; from a search box, ↓ goes straight to its rows", () => {
    draw(`${menuHtml}${rowsHtml.replace("<ul>", '<button id="all">All</button><ul>')}`);
    expect(walk("Down", "Up", "Up", "Down")).toEqual(["one", "all", "find", "one"]);
    expect(document.activeElement).toBe(document.body);
  });

  it("from a search box with no rows, ↓ goes to what is under it", () => {
    draw('<input id="find" type="search" /><button id="add">Add</button>');
    expect(walk("Right", "Down")).toEqual(["find", "add"]);
  });

  it("over a box that searches nothing, ↓ goes to what is under it", () => {
    draw(`${rowsHtml}<input id="name" /><button id="save">Save</button>`);
    expect(walk("Up", "Down", "Down", "Down", "Down")).toEqual(["two", "pay", "name", "save", "save"]);
  });

  it("← goes to the open tab and, past the first, to the open section; → comes back", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Left", "Left", "Up", "Left")).toEqual(["later", "today", "today", "tasks"]);
    expect(walk("Up", "Up", "Left", "Down", "Right")).toEqual(["notes", "notes", "notes", "tasks", "later"]);
  });

  it("from a row, ← goes to the menu, and → stays with nothing there", () => {
    draw(menuHtml + tabsHtml + rowsHtml);
    expect(walk("Down", "Right", "Left")).toEqual(["one", "one", "tasks"]);
  });

  it("→ goes into the screen: with no tabs, to its rows; with none, to its search box, or to the first it has", () => {
    draw(menuHtml + rowsHtml);
    expect(walk("Right")).toEqual(["one"]);
    draw(`${menuHtml}<button id="scan">Scan</button><input id="find" type="search" />`);
    expect(walk("Left", "Right")).toEqual(["tasks", "find"]);
    draw(`<header><button>Dark</button></header><button id="scan">Scan</button>`);
    expect(walk("Down")).toEqual(["scan"]);
  });

  it("with no section open, the menu starts at its first", () => {
    draw(menuHtml.replace('aria-current="true"', 'aria-current="false"'));
    expect(walk("Left")).toEqual(["notes"]);
  });
});

describe("RF-TE-04, RF-TE-05: tabs inside a screen", () => {
  const under = menuHtml + tabsHtml + viewsHtml + '<ul><li id="one" data-mark>One</li></ul>';

  it("↓ from the section's tabs goes to the open one, and on to its rows; ↑ comes back", () => {
    draw(under);
    expect(walk("Left", "Down", "Down", "Up", "Up")).toEqual(["later", "paid", "one", "paid", "later"]);
  });

  it("← and → walk them; from the first, ← goes to the section's tabs", () => {
    draw(under);
    expect(walk("Left", "Down", "Right", "Left", "Left")).toEqual(["later", "paid", "paid", "owed", "later"]);
  });

  it("with no tabs in the section, they are beside the menu", () => {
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

  it("in several lines, → goes on in the next one, and ↓ to the one under it", () => {
    draw(
      `<div data-tabs>${["a", "b", "c"].map((id) => `<button id="${id}" role="radio">${id}</button>`).join("")}</div>`,
    );
    ["a", "b", "c"].forEach((id, at) => {
      byId(id).getBoundingClientRect = () => new DOMRect((at % 2) * 110, at < 2 ? 0 : 50, 100, 40);
    });
    expect(walk("Down", "Right", "Right", "Up", "Down")).toEqual(["a", "b", "c", "a", "c"]);
  });

  it("a group with everything off is passed over", () => {
    draw(tabsHtml + viewsHtml.replaceAll("role=", "disabled role=") + '<p id="one" data-mark>One</p>');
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

// RF-TE-01, RF-TE-03, RF-TE-06, RF-TE-07, RF-TE-09, RF-TE-11, RF-TE-12 (CU-24 part A, ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, markedId, menuHtml, press, rowsHtml, tabsHtml, host } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

const page = menuHtml + tabsHtml + rowsHtml;
let navigation: Navigation;
let isOn = true;

beforeEach(() => {
  isOn = true;
  navigation = startNavigation({ ...host, isOn: () => isOn });
});
afterEach(() => navigation.stop());

describe("RF-TE-03: two focuses", () => {
  it("the arrows mark rows and the cursor stays in its box", () => {
    draw(page);
    byId("find").focus();
    expect(press("ArrowDown").defaultPrevented).toBe(true);
    press("ArrowDown");
    expect(markedId()).toBe("two");
    expect(navigation.marked()?.id).toBe("two");
    expect(document.activeElement).toBe(byId("find"));
  });

  it("a key someone already used does not move the mark", () => {
    draw(page);
    byId("find").onkeydown = (event) => event.preventDefault();
    press("ArrowDown", byId("find"));
    expect(markedId()).toBeUndefined();
  });

  it("with Ctrl, Alt, Shift or Meta an arrow is not the mark's", () => {
    draw(page);
    for (const held of ["ctrlKey", "altKey", "shiftKey", "metaKey"])
      press("ArrowDown", null, { [held]: true });
    expect(markedId()).toBeUndefined();
  });

  it("RF-TE-07: in the middle of a text, ← and → are the text's", () => {
    draw(page);
    byId("find").focus();
    byId<HTMLInputElement>("find").value = "screw";
    byId<HTMLInputElement>("find").setSelectionRange(2, 2);
    expect(press("ArrowLeft").defaultPrevented).toBe(false);
    expect(markedId()).toBeUndefined();
  });

  it("with nothing to mark, the arrow is the page's", () => {
    draw("<p>Nothing</p>");
    expect(press("ArrowDown").defaultPrevented).toBe(false);
  });
});

describe("RF-TE-06, RF-TE-12: Enter opens what is marked, and only that", () => {
  it("clicks the marked row, or the main thing inside it", () => {
    const clicks = draw(`${page}<div id="three" data-mark><a id="open" data-mark-main>Three</a></div>`);
    press("ArrowDown");
    press("Enter");
    byId("find").blur();
    press("ArrowUp");
    press("ArrowDown");
    press("ArrowDown");
    press("ArrowDown");
    press("Enter");
    expect(clicks).toEqual(["one", "open"]);
  });

  it("one Enter never does two things: the button with the cursor does not get it", () => {
    const clicks = draw(page);
    let reached = 0;
    byId("pay").focus();
    byId("pay").onkeydown = () => (reached += 1);
    press("ArrowDown");
    reached = 0;
    const enter = press("Enter", byId("pay"));
    expect(enter.defaultPrevented).toBe(true);
    expect(reached).toBe(0);
    expect(clicks).toEqual(["one"]);
  });

  it("with nothing marked, Enter is of whatever has the cursor", () => {
    const clicks = draw(page);
    byId("find").focus();
    expect(press("Enter").defaultPrevented).toBe(false);
    expect(clicks).toEqual([]);
  });

  it("Enter with Alt held is not the mark's", () => {
    const clicks = draw(page);
    press("ArrowDown");
    press("Enter", null, { altKey: true });
    expect(clicks).toEqual([]);
  });
});

describe("RF-TE-09, RF-TE-11: what takes the mark away", () => {
  it.each([
    ["Esc", () => void press("Escape")],
    ["a click", () => void byId("pay").dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))],
    ["writing", () => void byId("find").dispatchEvent(new Event("input", { bubbles: true }))],
    ["the cursor going to a button", () => byId("pay").focus()],
  ])("%s", (_, act) => {
    draw(page);
    press("ArrowDown");
    expect(markedId()).toBe("one");
    act();
    expect(markedId()).toBeUndefined();
  });

  it("Esc keeps what is written, and without a mark it is the page's", () => {
    draw(page);
    press("ArrowDown");
    expect(press("Escape").defaultPrevented).toBe(true);
    expect(press("Escape").defaultPrevented).toBe(false);
  });

  it("tells each change once, for whoever draws it", () => {
    draw(page);
    const told: (string | undefined)[] = [];
    const tell = (event: Event): void =>
      void told.push((event as CustomEvent<HTMLElement | null>).detail?.id);
    document.addEventListener("keyboard:mark", tell);
    press("ArrowUp");
    press("ArrowDown");
    press("Escape");
    press("Escape");
    document.removeEventListener("keyboard:mark", tell);
    expect(told).toEqual(["two", undefined]);
  });
});

describe("RF-TE-01: only when it is on", () => {
  it("off, no key moves anything", () => {
    draw(page);
    isOn = false;
    press("ArrowDown");
    expect(markedId()).toBeUndefined();
  });

  it("stopped, it leaves nothing marked and hears nothing", () => {
    draw(page);
    press("ArrowDown");
    navigation.stop();
    expect(markedId()).toBeUndefined();
    press("ArrowDown");
    expect(markedId()).toBeUndefined();
  });
});

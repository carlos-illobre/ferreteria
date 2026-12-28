// RF-TE-13, RF-TE-14 (ADR-0058 §2, §7)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createOneAction } from "./oneAction";
import { byId, draw, press, rowsHtml, host } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

describe("RF-TE-13: a held key does the action once", () => {
  it("Enter held on what is marked opens it once", () => {
    const clicks = draw(rowsHtml);
    press("ArrowDown");
    press("Enter");
    for (let i = 0; i < 5; i += 1) press("Enter", null, { repeat: true });
    expect(clicks).toEqual(["one"]);
  });

  it.each(["Enter", " "])("«%s» held on a button does not reach it again", (key) => {
    draw(rowsHtml);
    byId("pay").focus();
    expect(press(key).defaultPrevented).toBe(false);
    expect(press(key, null, { repeat: true }).defaultPrevented).toBe(true);
  });

  it("Enter held in a box of one line does not confirm again; the arrows do repeat", () => {
    draw(rowsHtml);
    byId("find").focus();
    expect(press("Enter", null, { repeat: true }).defaultPrevented).toBe(true);
    press("ArrowDown", null, { repeat: true });
    press("ArrowDown", null, { repeat: true });
    expect(navigation.marked()?.id).toBe("two");
  });

  it("what writes keeps repeating: spaces in a box, lines in a text", () => {
    draw(`${rowsHtml}<textarea id="note"></textarea>`);
    expect(press(" ", byId("find"), { repeat: true }).defaultPrevented).toBe(false);
    expect(press("Enter", byId("note"), { repeat: true }).defaultPrevented).toBe(false);
  });
});

describe("RF-TE-14: a barcode reader that types presses no button", () => {
  // The key that comes `ms` after a digit, on `id`: does it press nothing?
  const isStopped = (
    id: string,
    ms: number,
    how: { key?: string; before?: KeyboardEventInit } = {},
  ): boolean => {
    const { key = "Enter", before } = how;
    draw(rowsHtml);
    const oneAction = createOneAction();
    const at = (one: string, timeStamp: number, init: KeyboardEventInit = {}): boolean => {
      const event = new KeyboardEvent("keydown", { key: one, ...init });
      Object.defineProperties(event, { timeStamp: { value: timeStamp }, target: { value: byId(id) } });
      return oneAction.isExtra(event, oneAction.isGlued(event));
    };
    at("7", 1000, before);
    const isExtra = at(key, 1000 + ms);
    // The button would be pressed when the space comes up.
    expect(oneAction.isExtraUp(new KeyboardEvent("keyup", { key: " " }))).toBe(isExtra && key === " ");
    return isExtra;
  };

  it.each(["Enter", " "])(
    "«%s» glued to the last character does not press the button with the cursor",
    (key) => expect(isStopped("pay", 5, { key })).toBe(true),
  );
  it.each(["Enter", " "])("in a box «%s» does what it always does", (key) =>
    expect(isStopped("find", 5, { key })).toBe(false),
  );
  it("a person's is slower", () => expect(isStopped("pay", 50)).toBe(false));
  it("nor is a shortcut a digit: the Enter right after it is a person's", () =>
    expect(isStopped("pay", 5, { before: { altKey: true } })).toBe(false));
});

describe("RF-TE-13, RF-TE-14: on the page", () => {
  const up = (key: string): KeyboardEvent => {
    const event = new KeyboardEvent("keyup", { key, bubbles: true, cancelable: true });
    (document.activeElement as Element).dispatchEvent(event);
    return event;
  };

  it("a code with a space inside: neither the space nor its coming up reach the button", () => {
    draw(rowsHtml);
    byId("pay").focus();
    press("B");
    expect(press(" ").defaultPrevented).toBe(true);
    expect(up(" ").defaultPrevented).toBe(true);
  });

  it("a person's space, held or not, still presses it when it comes up", () => {
    draw(rowsHtml);
    byId("pay").focus();
    expect(press(" ").defaultPrevented).toBe(false);
    press(" ", null, { repeat: true });
    expect(up(" ").defaultPrevented).toBe(false);
  });

  it.each(["Enter", " "])("a button that is saving (aria-busy) is not pressed with «%s»", (key) => {
    draw(rowsHtml);
    byId("pay").setAttribute("aria-busy", "true");
    byId("pay").focus();
    expect(press(key).defaultPrevented).toBe(true);
  });

  it("nor is the main thing of a marked row, while what is around it loads does not matter", () => {
    const clicks = draw('<ul aria-busy="true"><li data-mark><b id="name" data-mark-main></b></li></ul>');
    press("ArrowDown");
    press("Enter");
    byId("name").setAttribute("aria-busy", "true");
    press("Enter");
    expect(clicks).toEqual(["name"]);
  });

  it("a reader's Enter opens nothing that is marked, with the cursor in a box", () => {
    const clicks = draw(rowsHtml);
    byId("find").focus();
    press("7");
    press("ArrowDown");
    press("Enter");
    expect(clicks).toEqual([]);
  });
});

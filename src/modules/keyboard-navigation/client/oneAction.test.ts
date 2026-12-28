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
  // The Enter that comes `ms` after a digit, on `id`: is it one too many?
  const isStopped = (id: string, ms: number, more: KeyboardEventInit = {}): boolean => {
    draw(rowsHtml);
    const isExtra = createOneAction();
    const at = (key: string, timeStamp: number): boolean => {
      const event = new KeyboardEvent("keydown", { key, ...more });
      Object.defineProperties(event, { timeStamp: { value: timeStamp }, target: { value: byId(id) } });
      return isExtra(event);
    };
    at("7", 1000);
    return at("Enter", 1000 + ms);
  };

  it("an Enter glued to the last digit does not press the button with the cursor", () =>
    expect(isStopped("pay", 5)).toBe(true));
  it("in a box it confirms, as always", () => expect(isStopped("find", 5)).toBe(false));
  it("a person's Enter is slower", () => expect(isStopped("pay", 50)).toBe(false));
  it("nor is a shortcut a digit: the Enter right after it is a person's", () =>
    expect(isStopped("pay", 5, { altKey: true })).toBe(false));
});

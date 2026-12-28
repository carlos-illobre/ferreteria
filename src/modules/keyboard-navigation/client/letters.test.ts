// RF-TE-14, RF-TE-18 (ADR-0058 §2): a letter alone in the menu, a person's or a barcode reader's.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { alone, byId, draw, host, markedId, menuHtml, press, rowsHtml } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
let clicks: string[];
beforeEach(() => {
  clicks = draw(menuHtml + rowsHtml);
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

describe("RF-TE-14: a letter alone", () => {
  it("a code a reader types there opens nothing, not even with its first letter", async () => {
    navigation.toMenu();
    for (const key of ["n", "7", " ", "t", "Enter"]) press(key);
    await alone();
    expect(clicks).toEqual([]);
    expect(markedId()).toBe("tasks");
  });

  it("a key that is no character right after it does not lose it: the letter chooses first", async () => {
    navigation.toMenu();
    press("n");
    press("Shift");
    expect(clicks).toEqual([]);
    press("Alt", null, { altKey: true });
    expect(clicks).toEqual(["notes"]);
    await alone();
    expect(clicks).toEqual(["notes"]);
  });

  it("out of the menu before its moment, the letter opens nothing", async () => {
    navigation.toMenu();
    press("n");
    byId("pay").dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await alone();
    navigation.toMenu();
    press("n");
    navigation.stop();
    await alone();
    expect(clicks).toEqual([]);
  });
});

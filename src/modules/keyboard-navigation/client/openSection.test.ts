// RF-TE-18, CU-24 (ADR-0058 §2): a section opened from the menu.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { alone, byId, draw, host, markedId, menuHtml, press, rowsHtml, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
let told: boolean[];
let clicks: string[];
beforeEach(() => {
  told = [];
  clicks = draw(menuHtml + rowsHtml);
  navigation = startNavigation({ ...host, onMenu: (isIn) => void told.push(isIn) });
});
afterEach(() => navigation.stop());

describe("RF-TE-18: a section opened with the keyboard", () => {
  it("the section opened, the next arrow is the new screen's", async () => {
    navigation.toMenu();
    press("n");
    await alone();
    expect([markedId(), told]).toEqual([undefined, [true, false]]);
    press("ArrowDown");
    expect(markedId()).toBe("one");
  });

  it.each(["n", "Enter"])(
    "the cursor goes to the new screen's search box when it is there, %s",
    async (key) => {
      navigation.toMenu();
      press(key);
      await alone();
      byId("find").remove();
      await seen();
      expect(document.activeElement).toBe(document.body);
      byId("pay").insertAdjacentHTML("beforebegin", '<input id="find" type="search" />');
      await seen();
      expect(document.activeElement).toBe(byId("find"));
    },
  );

  it("not if the person did something else first", async () => {
    navigation.toMenu();
    press("n");
    await alone();
    press("Tab");
    byId("find").replaceWith(Object.assign(document.createElement("input"), { type: "search" }));
    await seen();
    expect(document.activeElement).toBe(document.body);
  });

  it("Enter on something of the menu that is no section («More») leaves the mark on it", () => {
    byId("notes").removeAttribute("data-key");
    navigation.toMenu();
    press("ArrowUp");
    press("Enter");
    expect([markedId(), clicks]).toEqual(["notes", ["notes"]]);
  });
});

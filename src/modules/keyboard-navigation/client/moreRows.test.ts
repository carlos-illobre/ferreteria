// RF-TE-17 (ADR-0058 §2): more rows brought with the keyboard: the mark goes to the first new one.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, host, markedId, press, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
let isOn: boolean;
beforeEach(() => {
  isOn = true;
  navigation = startNavigation({ ...host, isOn: () => isOn });
  draw(
    '<ul id="list"><li id="one" data-mark>One</li></ul><button id="older" data-more-rows><i id="icon"></i></button>',
  );
});
afterEach(() => navigation.stop());

// The browser clicks the button with the keyboard (no count) or with the mouse.
const click = (id: string, detail = 0): void =>
  void byId(id).dispatchEvent(new MouseEvent("click", { bubbles: true, detail }));
const bring = async (id: string): Promise<void> => {
  byId("list").insertAdjacentHTML("beforeend", `<li id="${id}" data-mark>${id}</li><li data-mark>Next</li>`);
  await seen();
};

describe("RF-TE-17: «more» rows", () => {
  it("the mark goes to the first new one when they arrive, once", async () => {
    click("icon");
    byId("list").append(document.createElement("hr"));
    await seen();
    expect(markedId()).toBeUndefined();
    await bring("two");
    expect(markedId()).toBe("two");
    await bring("three");
    expect(markedId()).toBe("two");
  });

  it("not with the mouse, with another button, off, or after doing something else", async () => {
    click("older", 1);
    await bring("a");
    click("list");
    await bring("b");
    isOn = false;
    click("older");
    await bring("c");
    isOn = true;
    click("older");
    press("Tab");
    await bring("d");
    expect(markedId()).toBeUndefined();
  });
});

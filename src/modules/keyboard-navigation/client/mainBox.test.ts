// RF-TE-44, RF-TE-18 (CU-24, ADR-0058 §2): a screen opens with the cursor in its main box.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { alone, byId, draw, host, markedId, menuHtml, press, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

const screen = (id: string): string => `<main><input id="${id}" data-main-box value="nails" /></main>`;
const other = '<input id="other" />';

let navigation: Navigation;
let isOn = true;
beforeEach(() => {
  isOn = true;
  draw(menuHtml);
  navigation = startNavigation({ ...host, isOn: () => isOn });
});
afterEach(() => navigation.stop());

const cursor = (): string => document.activeElement?.id ?? "";
const add = async (html: string): Promise<void> => {
  document.body.insertAdjacentHTML("beforeend", html);
  await seen();
};

describe("RF-TE-44: the main box of a screen that opens", () => {
  it("has the cursor at once, with its content selected", async () => {
    await add(screen("find"));
    navigation.toMainBox();
    expect([cursor(), byId<HTMLInputElement>("find").selectionEnd]).toEqual(["find", 5]);
  });

  it("or as soon as it comes; the one of the screen before may still be there", async () => {
    await add(screen("old"));
    navigation.toMainBox();
    await add(screen("new"));
    expect(cursor()).toBe("old");
    document.querySelector("main")?.remove();
    await seen();
    expect(cursor()).toBe("new");
  });

  it("a screen without one leaves the cursor nowhere, and the arrows start at once", async () => {
    navigation.toMainBox();
    await add('<main><input id="other" /><ul><li id="one" data-mark>One</li></ul></main>');
    expect(cursor()).toBe("");
    press("ArrowDown");
    expect(markedId()).toBe("one");
  });

  it.each([
    ["a key", () => void press("ArrowDown")],
    ["a click", () => void document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))],
    ["writing somewhere else", () => byId("other").focus()],
    ["a window over it", () => void add('<div role="dialog">Wait</div>')],
  ])("comes late, after %s: the cursor stays where it is", async (_, act) => {
    await add(other);
    navigation.toMainBox();
    act();
    const was = cursor();
    await add(screen("find"));
    expect(cursor()).toBe(was);
  });

  it("RF-TE-01: not on the phone, where it would bring its keyboard", async () => {
    isOn = false;
    await add(screen("find"));
    navigation.toMainBox();
    expect(cursor()).toBe("");
  });

  it.each(["n", "Enter"])("RF-TE-18: a section opened from the menu with %s loses the mark", async (key) => {
    navigation.toMenu();
    press(key);
    await alone();
    expect(markedId()).toBeUndefined();
  });

  it("RF-TE-18: the section that is open, chosen again, puts the cursor back in its main box", async () => {
    await add(screen("find"));
    navigation.toMenu();
    press("Enter");
    expect([cursor(), markedId()]).toEqual(["find", undefined]);
  });

  it("Enter on something of the menu that is no section («More») leaves the mark on it", () => {
    byId("notes").removeAttribute("data-key");
    navigation.toMenu();
    press("ArrowUp");
    press("Enter");
    expect(markedId()).toBe("notes");
  });
});

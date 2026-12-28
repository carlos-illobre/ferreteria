// RF-TE-13, RF-TE-23 (CU-24 part B, ADR-0058 §3): a shortcut pressed twice by mistake does one thing, and what was typed
// in a box is kept before doing it.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, pageHtml, press, pressAlt, soon, tableOf } from "./pageFixtures";
import { startShortcuts } from "./startShortcuts";

let clicks: string[];
let place: string;
let stop: () => void;

beforeEach(() => {
  clicks = draw(pageHtml);
  place = "notes";
  stop = startShortcuts({
    isOn: () => true,
    table: tableOf([]),
    choices: [],
    place: () => place,
    row: () => document.querySelector("li"),
    showKeys: () => undefined,
  });
});
afterEach(() => stop());

const openWindow = (): void =>
  document.body.insertAdjacentHTML(
    "beforeend",
    '<div role="dialog" id="window"><button id="yes" data-shortcut="window.main">Yes</button></div>',
  );

describe("RF-TE-13: the same key", () => {
  it("pressed again within 600 ms does nothing, and nobody else gets it; later it does", () => {
    pressAlt("p");
    soon(599);
    expect(pressAlt("p").defaultPrevented).toBe(true);
    expect(clicks).toEqual(["save"]);
    soon(600);
    pressAlt("p");
    expect(clicks).toEqual(["save", "save"]);
  });

  it("pressed again and again, it goes on being one", () => {
    pressAlt("p");
    for (let i = 0; i < 5; i += 1) {
      soon(400);
      pressAlt("p");
    }
    expect(clicks).toEqual(["save"]);
  });
});

describe("RF-TE-13: another key within 600 ms", () => {
  it("nothing moved: it does its own", () => {
    pressAlt("i");
    soon(100);
    pressAlt("p");
    expect(clicks).toEqual(["hide", "save"]);
  });

  it.each<[string, () => void, [string, string]]>([
    ["the screen changed", () => (place = "tasks"), ["k", "done"]],
    ["a window opened", openWindow, ["p", "yes"]],
    ["the row went", () => document.querySelector("li")?.remove(), ["p", "save"]],
  ])("%s: it does nothing; later it does", (_, move, [key, button]) => {
    pressAlt("i");
    move();
    soon(599);
    expect(pressAlt(key).defaultPrevented).toBe(true);
    expect(clicks).toEqual(["hide"]);
    pressAlt(key);
    expect(clicks).toEqual(["hide", button]);
  });

  it("a window that is closing (inert) no longer holds the page back", () => {
    openWindow();
    byId("window").setAttribute("inert", "");
    pressAlt("p");
    expect(clicks).toEqual(["save"]);
  });
});

describe("RF-TE-23: what was typed is kept first, as when a click leaves the box", () => {
  const type = (): void => {
    byId("find").focus();
    byId("find").dispatchEvent(new Event("input", { bubbles: true }));
  };

  it("the box hears that it changed, once, before the button is pressed; the cursor stays", () => {
    byId("find").addEventListener("change", () => clicks.push("kept"));
    type();
    pressAlt("p");
    pressAlt("i");
    expect(clicks).toEqual(["kept", "save", "hide"]);
    expect(document.activeElement).toBe(byId("find"));
  });

  it("nothing typed, or already kept: it hears nothing", () => {
    pressAlt("p");
    type();
    byId("find").dispatchEvent(new Event("change", { bubbles: true }));
    byId("find").addEventListener("change", () => clicks.push("kept"));
    pressAlt("i");
    expect(clicks).toEqual(["save", "hide"]);
    expect(press("a").defaultPrevented).toBe(false);
  });
});

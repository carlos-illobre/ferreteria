// RF-TE-24 to RF-TE-26, RF-TE-28 (CU-24 part B, ADR-0058 §3): which shortcuts work in each screen and window.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, pageHtml, pressAlt, tableOf } from "./pageFixtures";
import { type ShortcutsSetup, startShortcuts } from "./startShortcuts";

let clicks: string[];
let ran: string[];
let stop: () => void = () => undefined;

const start = (more: Partial<ShortcutsSetup> = {}): void => {
  stop();
  stop = startShortcuts({
    isOn: () => true,
    table: tableOf(ran),
    choices: [],
    place: () => "notes",
    row: () => byId("two"),
    showKeys: () => undefined,
    ...more,
  });
};

beforeEach(() => {
  ran = [];
  clicks = draw(pageHtml);
  start();
});
afterEach(() => stop());

describe("RF-TE-24: what has neither undo nor confirmation", () => {
  it("the cursor goes to the button and Enter does it, also with another key", () => {
    expect(pressAlt("l").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(byId("discard"));
    byId("find").focus();
    start({ choices: [{ action: "notes.discard", keys: "Alt+Y" }] });
    pressAlt("y");
    expect(document.activeElement).toBe(byId("discard"));
    expect(clicks).toEqual([]);
  });
});

describe("RF-TE-25: each screen has its own, and a window the window's", () => {
  it("another screen's does nothing here; the whole app's work in all", () => {
    pressAlt("k");
    expect(clicks).toEqual([]);
    start({ place: () => "tasks" });
    pressAlt("k");
    pressAlt("p");
    pressAlt("i");
    expect(clicks).toEqual(["done", "hide"]);
  });

  const withWindow = (main: string): string =>
    `${pageHtml}<div role="dialog">
      <button id="delete-in" data-shortcut="notes.save">Another</button>
      <button id="hide-in" data-shortcut="app.hide">Hide</button>${main}</div>`;

  it("P is its main button, and the screen's wait, also what has no button", () => {
    clicks = draw(withWindow('<button id="yes" data-shortcut="window.main">Yes</button>'));
    expect(pressAlt("p").defaultPrevented).toBe(true);
    pressAlt("b");
    pressAlt("x");
    pressAlt("0");
    expect(clicks).toEqual(["yes"]);
    expect(ran).toEqual([]);
    // What the table has inside the window works there.
    pressAlt("i");
    expect(clicks).toEqual(["yes", "hide-in"]);
  });

  it("P is the window's main button also for who gave P to something else", () => {
    clicks = draw(withWindow('<button id="yes" data-shortcut="window.main">Yes</button>'));
    start({ choices: [{ action: "app.hide", keys: "Alt+P" }] });
    pressAlt("p");
    expect(clicks).toEqual(["yes"]);
  });

  it("a window without a main button: P does nothing", () => {
    clicks = draw(withWindow(""));
    expect(pressAlt("p").defaultPrevented).toBe(false);
    expect(clicks).toEqual([]);
  });

  it("RF-TE-24: the only protection of what it does ([data-shortcut-ask]) gets the cursor, not the click", () => {
    clicks = draw(withWindow('<button id="yes" data-shortcut="window.main" data-shortcut-ask>Yes</button>'));
    pressAlt("p");
    pressAlt("p");
    expect(document.activeElement).toBe(byId("yes"));
    expect(clicks).toEqual([]);
  });

  it.each(['role="menu"', 'aria-modal="true"'])(
    "%s is a window too; of two, the last one that is visible",
    (attribute) => {
      clicks = draw(`${withWindow('<button id="yes" data-shortcut="window.main">Yes</button>')}
        <div ${attribute}><button id="top" data-shortcut="window.main">Ok</button></div>
        <div role="dialog" style="display: none"><button id="gone" data-shortcut="window.main">No</button></div>`);
      pressAlt("p");
      expect(clicks).toEqual(["top"]);
    },
  );
});

describe("RF-TE-26, RF-TE-28: each person's keys", () => {
  it("the chosen key works and the table's does not", () => {
    start({
      choices: [
        { action: "notes.save", keys: "Alt+Y" },
        { action: "notes.print", keys: "Alt+N" },
      ],
    });
    pressAlt("p");
    pressAlt("y");
    pressAlt("n");
    expect(clicks).toEqual(["save", "print"]);
  });
});

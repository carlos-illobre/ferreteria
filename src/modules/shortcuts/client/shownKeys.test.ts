// RF-TE-22, RF-TE-27 (CU-24 part B, ADR-0058 §3): the letters over the buttons while Alt is held.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, pageHtml, press, pressAlt, release, tableOf } from "./pageFixtures";
import { type ShortcutsSetup, startShortcuts } from "./startShortcuts";

let calls: string[][];
let stop: () => boolean | undefined = () => undefined;

const start = (more: Partial<ShortcutsSetup> = {}): void => {
  stop();
  stop = startShortcuts({
    isOn: () => true,
    table: tableOf([]),
    choices: [],
    place: () => "notes",
    row: () => byId("one"),
    showKeys: (keys) => void calls.push(keys.map(({ button, keys: shown }) => `${button.id} ${shown}`)),
    ...more,
  });
};
const all = ["hide Alt+I", "find Alt+B", "save Alt+P", "discard Alt+L", "delete-one Alt+X"];

beforeEach(() => {
  calls = [];
  draw(pageHtml);
  start();
});
afterEach(() => stop());

describe("RF-TE-22: the letters", () => {
  it("are asked for when Alt goes down, once, and go away when it comes up", () => {
    expect(pressAlt("Alt").defaultPrevented).toBe(true);
    expect(pressAlt("Alt", { repeat: true }).defaultPrevented).toBe(true);
    expect(calls).toEqual([all]);
    release("Alt");
    expect(calls).toEqual([all, []]);
  });

  it("go away when the window loses the focus (Alt + Tab), and only if they were there", () => {
    pressAlt("Alt");
    dispatchEvent(new Event("blur"));
    dispatchEvent(new Event("blur"));
    release("Alt");
    expect(calls).toEqual([all, []]);
  });

  it("go away when it is stopped", () => {
    pressAlt("Alt");
    stop();
    expect(calls).toEqual([all, []]);
  });

  it("RF-TE-26: started again with Alt still down, because the person's keys arrived, are the new ones", () => {
    pressAlt("Alt");
    const first = stop;
    stop = () => undefined;
    const isAltHeld = first() === true;
    expect(isAltHeld).toBe(true);
    start({ isAltHeld, choices: [{ action: "notes.save", keys: "Alt+K" }] });
    expect(calls.at(-1)).toEqual(all.map((shown) => (shown === "save Alt+P" ? "save Alt+K" : shown)));
    release("Alt");
    expect(calls.at(-1)).toEqual([]);
    expect(stop()).toBe(false);
  });

  it("follow what a shortcut changed when its key comes up, with Alt still down", () => {
    pressAlt("Alt");
    pressAlt("p");
    byId("save").remove();
    release("p", { altKey: true });
    expect(calls.at(-1)).toEqual(all.filter((shown) => shown !== "save Alt+P"));
    release("Alt");
    release("p");
    expect(calls).toHaveLength(3);
  });

  it("RF-TE-23, RF-TE-27: only what would do something: neither the disabled nor what is not there", () => {
    byId("save").setAttribute("disabled", "");
    byId("discard").remove();
    start({ row: () => null });
    pressAlt("Alt");
    expect(calls).toEqual([["hide Alt+I", "find Alt+B"]]);
  });

  it("RF-TE-26: are the person's keys", () => {
    start({
      choices: [
        { action: "notes.save", keys: null },
        { action: "notes.print", keys: "Alt+N" },
      ],
    });
    pressAlt("Alt");
    expect(calls[0]).toContain("print Alt+N");
    expect(calls[0]).not.toContain("save Alt+P");
  });

  it("RF-TE-25: with a window open, only the window's", () => {
    draw(`${pageHtml}<div role="dialog"><button id="yes" data-shortcut="window.main">Yes</button></div>`);
    pressAlt("Alt");
    expect(calls).toEqual([["yes Alt+P"]]);
  });

  it("RF-TE-20: AltGr does not ask for them, nor another key, nor when it is off", () => {
    press("Alt", { altKey: true, ctrlKey: true });
    press("AltGraph");
    press("Shift", { shiftKey: true });
    start({ isOn: () => false });
    expect(pressAlt("Alt").defaultPrevented).toBe(false);
    expect(calls).toEqual([]);
  });

  it("RF-TE-20: with a digit of the number pad (Alt + 64 is @) Alt is the browser's until it comes up", () => {
    pressAlt("Alt");
    for (const digit of ["6", "4"]) {
      expect(pressAlt(digit, { code: `Numpad${digit}` }).defaultPrevented).toBe(false);
      expect(release(digit, { code: `Numpad${digit}`, altKey: true }).defaultPrevented).toBe(false);
    }
    expect(pressAlt("Alt", { repeat: true }).defaultPrevented).toBe(false);
    expect(pressAlt("p").defaultPrevented).toBe(false);
    expect(release("Alt").defaultPrevented).toBe(false);
    expect(calls).toEqual([all, []]);
    // The next time Alt goes down it is the shortcuts' again.
    expect(pressAlt("Alt").defaultPrevented).toBe(true);
    expect(calls).toEqual([all, [], all]);
  });

  it("RF-TE-20: also when Alt came up while the page did not have the focus", () => {
    pressAlt("6", { code: "Numpad6" });
    dispatchEvent(new Event("blur"));
    expect(pressAlt("p").defaultPrevented).toBe(true);
  });
});

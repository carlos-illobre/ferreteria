// RF-TE-26 (CU-24 part B, «Flujo — cambiar un atajo»; ADR-0058 §3): waiting for the new key.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type CapturedKey, captureKey } from "./captureKey";
import { byId, draw, pageHtml, press, pressAlt, tableOf } from "./pageFixtures";
import { startShortcuts } from "./startShortcuts";

let clicks: string[];
let shown: number;
let captured: CapturedKey[];
let stop: () => void;
let cancel: () => void = () => undefined;

beforeEach(() => {
  clicks = draw(pageHtml);
  shown = 0;
  captured = [];
  stop = startShortcuts({
    isOn: () => true,
    table: tableOf([]),
    choices: [],
    place: () => "notes",
    row: () => null,
    showKeys: () => void (shown += 1),
  });
});
afterEach(() => {
  cancel();
  stop();
});
const wait = (): void => {
  cancel = captureKey((key) => void captured.push(key));
};

describe("RF-TE-26: the new key", () => {
  it("is given once, and the shortcut that has it does nothing meanwhile", () => {
    wait();
    pressAlt("Alt");
    expect(pressAlt("p").defaultPrevented).toBe(true);
    expect(captured).toEqual([{ keys: "Alt+P", why: null }]);
    expect(clicks).toEqual([]);
    expect(shown).toBe(0);
  });

  it("then the shortcuts work again; the same key still held is not one", () => {
    wait();
    pressAlt("p");
    pressAlt("p", { repeat: true });
    expect(clicks).toEqual([]);
    pressAlt("p");
    expect(clicks).toEqual(["save"]);
    expect(captured).toHaveLength(1);
  });

  it.each<[string, KeyboardEventInit, CapturedKey]>([
    ["d", { altKey: true }, { keys: "Alt+D", why: "browser" }],
    ["Escape", {}, { keys: "Escape", why: "navigation" }],
    ["k", {}, { keys: "K", why: "shape" }],
  ])("%s %o cannot be chosen: it says why, and the page does not get it", (key, held, expected) => {
    wait();
    let reached = false;
    byId("find").onkeydown = () => (reached = true);
    byId("find").focus();
    expect(press(key, held).defaultPrevented).toBe(true);
    expect(captured).toEqual([expected]);
    expect(reached).toBe(false);
  });

  it("the keys the host leaves to the page reach it, and the wait goes on", () => {
    cancel = captureKey(
      (key) => void captured.push(key),
      (keys) => keys === "Enter",
    );
    byId("save").focus();
    expect(press("Enter").defaultPrevented).toBe(false);
    expect(captured).toEqual([]);
    pressAlt("y");
    expect(captured).toEqual([{ keys: "Alt+Y", why: null }]);
  });

  it("a key held since before, or one that only accompanies, is not the new one", () => {
    wait();
    press("Enter", { repeat: true });
    for (const key of ["Alt", "AltGraph", "Control", "Shift", "Meta"]) press(key);
    expect(captured).toEqual([]);
  });

  it("cancelled, nothing is given and the shortcuts work again; cancelling twice changes nothing", () => {
    wait();
    cancel();
    cancel();
    pressAlt("p");
    expect(captured).toEqual([]);
    expect(clicks).toEqual(["save"]);
  });

  it("asked for again before a key comes, only the last one gets it", () => {
    wait();
    const first = cancel;
    wait();
    first();
    pressAlt("y");
    expect(captured).toEqual([{ keys: "Alt+Y", why: null }]);
    pressAlt("p");
    expect(clicks).toEqual(["save"]);
  });
});

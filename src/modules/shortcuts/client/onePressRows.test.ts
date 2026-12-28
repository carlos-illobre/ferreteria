// RF-TE-13 (ADR-0058 §3): the same shortcut on one row and the next: on purpose, or a slow double tap.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ShortcutAction } from "../shared/types";
import { clock, draw, pageHtml, press, pressAlt, soon, tableOf } from "./pageFixtures";
import { startShortcuts } from "./startShortcuts";

// An action of a row that is not done on one row after another.
const pay: ShortcutAction = { id: "bills.pay", name: "Pay", keys: "Alt+Y", isOfRow: true };
const payOf = (row: string): HTMLElement => {
  const button = document.createElement("button");
  button.id = `pay-${row}`;
  button.dataset["shortcut"] = pay.id;
  return button;
};

let clicks: string[];
let place: string;
let stop: () => void;

beforeEach(() => {
  vi.spyOn(performance, "now").mockImplementation(clock);
  clicks = draw(pageHtml);
  document.querySelectorAll("li").forEach((row) => row.append(payOf(row.id)));
  place = "notes";
  stop = startShortcuts({
    isOn: () => true,
    table: [...tableOf([]), { id: "bills", name: "Bills", actions: [pay] }],
    choices: [],
    place: () => place,
    row: () => document.querySelector("li"),
    showKeys: () => undefined,
  });
  press("Escape");
});
afterEach(() => {
  stop();
  vi.restoreAllMocks();
});

const after = (ms: number, key: string): void => {
  soon(ms);
  pressAlt(key);
};

describe("the same key on the next row", () => {
  it("taking rows out, only a double tap is one: at a normal pace one goes after another", () => {
    after(1000, "x");
    document.querySelector("li")?.remove();
    after(249, "x");
    expect(clicks).toEqual(["delete-one"]);
    after(1, "x");
    expect(clicks).toEqual(["delete-one", "delete-two"]);
  });

  it("what the table does not say goes in a row waits like any other: a slow double tap is one", () => {
    place = "bills";
    after(1000, "y");
    document.querySelector("li")?.remove();
    after(300, "y");
    expect(clicks).toEqual(["pay-one"]);
    after(600, "y");
    expect(clicks).toEqual(["pay-one", "pay-two"]);
  });
});

// RF-TE-26, RF-US-31 (ADR-0058 §5): the device's copy of the person's keys.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { forgetShortcuts, keepShortcuts, myShortcuts, readKeptShortcuts } from "./myShortcuts";

const choices = [
  { action: "sell.charge", keys: "Alt+K" },
  { action: "sell.scan", keys: null },
];

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  myShortcuts.value = [];
});
afterEach(() => vi.unstubAllGlobals());

it("RF-TE-26: what was kept is there the next time, before the server answers", () => {
  keepShortcuts(choices);
  expect(myShortcuts.value).toEqual(choices);
  myShortcuts.value = [];
  readKeptShortcuts();
  expect(myShortcuts.value).toEqual(choices);
});

it("RF-TE-22: the same keys again, from the copy or from the server, are no change: the keyboard does not start again", () => {
  keepShortcuts(choices);
  const kept = myShortcuts.value;
  keepShortcuts(structuredClone(choices));
  readKeptShortcuts();
  expect(myShortcuts.value).toBe(kept);
  keepShortcuts([{ action: "sell.charge", keys: "Alt+M" }]);
  expect(myShortcuts.value).toEqual([{ action: "sell.charge", keys: "Alt+M" }]);
});

it("RF-US-31: forgotten, nothing is left on the device", () => {
  keepShortcuts(choices);
  forgetShortcuts();
  expect(myShortcuts.value).toEqual([]);
  readKeptShortcuts();
  expect(myShortcuts.value).toEqual([]);
});

it("RF-TE-20: a key that is not allowed is dropped; the others stay", () => {
  localValue.write(
    "ferrebress-shortcuts",
    JSON.stringify([{ action: "sell.find", keys: "A" }, { action: "sell.scan", keys: "Ctrl+W" }, ...choices]),
  );
  readKeptShortcuts();
  expect(myShortcuts.value).toEqual(choices);
});

it.each(["not json", "{}", "[null]", '[{"action":"a.b"}]', '[{"action":1,"keys":null}]'])(
  "a broken copy (%s) leaves the factory's keys",
  (kept) => {
    localValue.write("ferrebress-shortcuts", kept);
    readKeptShortcuts();
    expect(myShortcuts.value).toEqual([]);
  },
);

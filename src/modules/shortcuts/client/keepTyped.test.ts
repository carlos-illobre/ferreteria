// RF-TE-23 (CU-24 part B, ADR-0058 §3): what was typed in a box is kept before a shortcut does anything.
// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from "vitest";
import { byId, draw, pageHtml, pressAlt, tableOf } from "./pageFixtures";
import { startShortcuts } from "./startShortcuts";

let stop: () => void;

beforeEach(() => {
  draw(pageHtml);
  stop = startShortcuts({
    isOn: () => true,
    table: tableOf([]),
    choices: [],
    place: () => "notes",
    row: () => null,
    showKeys: () => undefined,
  });
});
afterEach(() => stop());

const told = (id: string): string[] => {
  const events: string[] = [];
  byId(id).focus();
  for (const type of ["blur", "focus"]) byId(id).addEventListener(type, () => events.push(type));
  byId("save").addEventListener("click", () => events.push("click"));
  pressAlt("p");
  expect(document.activeElement).toBe(byId(id));
  return events;
};

it("the cursor leaves the box and comes back before the button is pressed", () => {
  document.body.insertAdjacentHTML("beforeend", '<input id="discount" />');
  expect(told("discount")).toEqual(["blur", "focus", "click"]);
});

it("a search box is left alone: it is kept as it is typed", () => {
  expect(told("find")).toEqual(["click"]);
});

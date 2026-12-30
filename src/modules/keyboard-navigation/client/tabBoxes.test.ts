// RF-TE-08, RF-VE-15 (CU-24, ADR-0058 §2): Tab goes from box to box, and to the main button after the last one.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, host, press, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

const form = `
  <button id="x">x</button>
  <input id="name" />
  <input id="own" type="checkbox" />
  <input id="read" readonly />
  <p id="row" data-mark>Row <span data-steps><input id="many" readonly /><button>+</button></span></p>
  <input id="off" disabled />
  <div data-own-keys><input id="drawn" /></div>
  <textarea id="note"></textarea>
  <button id="save" data-main>Save</button>
  <button id="end">End</button>`;

let navigation: Navigation;
beforeEach(() => {
  draw(form);
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

const back = { shiftKey: true };
const tab = (times: number, more: KeyboardEventInit = {}): string[] =>
  Array.from({ length: times }, () => {
    press("Tab", null, more);
    return document.activeElement?.id ?? "";
  });
const openWindow = async (inside: string): Promise<void> => {
  document.body.insertAdjacentHTML("beforeend", `<div role="dialog" id="w">${inside}</div>`);
  await seen();
};

describe("RF-TE-08: Tab, from box to box", () => {
  it("in order, then the main button, and round again; Shift + Tab, the other way", () => {
    expect(tab(5)).toEqual(["name", "many", "note", "save", "name"]);
    expect(tab(3, back)).toEqual(["save", "note", "many"]);
  });

  it("from wherever the cursor or the mark is", () => {
    byId("own").focus();
    expect(tab(1)).toEqual(["many"]);
    byId("own").focus();
    expect(tab(1, back)).toEqual(["name"]);
    byId("end").focus();
    expect(tab(1)).toEqual(["save"]);
    byId("x").focus();
    expect(tab(1, back)).toEqual(["save"]);
    byId("name").focus();
    byId("row").setAttribute("data-marked", "");
    expect(tab(1)).toEqual(["many"]);
  });

  it("into the box that is only marked; Shift + Tab, to the one before", () => {
    const markNote = (): void => {
      (document.activeElement as HTMLElement).blur();
      byId("note").setAttribute("data-marked", "");
    };
    markNote();
    expect(tab(1)).toEqual(["note"]);
    markNote();
    expect(tab(1, back)).toEqual(["many"]);
  });

  it("with the main button off, straight to the first box", () => {
    byId<HTMLButtonElement>("save").disabled = true;
    byId("note").focus();
    expect(tab(1)).toEqual(["name"]);
    byId<HTMLButtonElement>("save").disabled = false;
    // RF-GE-14: off, saying why, the arrows reach it.
    byId("save").setAttribute("aria-disabled", "true");
    byId("note").focus();
    expect(tab(1)).toEqual(["name"]);
  });

  it("with Ctrl, Alt or Meta, or in what has its own keys, it is the browser's", () => {
    for (const held of ["ctrlKey", "altKey", "metaKey"])
      expect(press("Tab", null, { [held]: true }).defaultPrevented).toBe(false);
    byId("drawn").focus();
    expect(press("Tab").defaultPrevented).toBe(false);
  });

  it("in a window, only its boxes", async () => {
    await openWindow('<input id="a" /><input id="b" /><button data-main id="ok">Ok</button>');
    expect(tab(4)).toEqual(["a", "b", "ok", "a"]);
  });
});

describe("RF-TE-08, RF-VE-15: a main button that charges, deletes or takes away", () => {
  it("is not in the round until something is written in its window", async () => {
    byId("name").dispatchEvent(new Event("input", { bubbles: true }));
    await openWindow('<input id="why" /><button data-main data-danger id="void">Void</button>');
    expect(tab(2)).toEqual(["why", "why"]);
    byId("why").dispatchEvent(new Event("input", { bubbles: true }));
    expect(tab(2)).toEqual(["void", "why"]);
  });
});

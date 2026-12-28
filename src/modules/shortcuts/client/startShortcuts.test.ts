// RF-TE-01, RF-TE-13, RF-TE-20, RF-TE-23, RF-TE-27 (CU-24 part B, ADR-0058 §3): what each key does.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, pageHtml, press, pressAlt, release, tableOf } from "./pageFixtures";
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

describe("RF-TE-23: a shortcut does what a click on its button does", () => {
  it("clicks the button of the screen that is open, and the key is used up", () => {
    expect(pressAlt("p").defaultPrevented).toBe(true);
    expect(clicks).toEqual(["save"]);
  });

  it("RF-TE-20: also with the cursor in a box, which keeps it; a box gets the cursor", () => {
    expect(pressAlt("b").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(byId("find"));
    pressAlt("p");
    expect(document.activeElement).toBe(byId("find"));
    expect(clicks).toEqual(["save"]);
  });

  it.each(["<textarea", "<select", "<div contenteditable", '<input type="number"'])(
    "%s…> is a box: the cursor goes to it, no click",
    (tag) => {
      clicks = draw(`${tag} id="box" tabindex="0" data-shortcut="notes.find"></div>`);
      pressAlt("b");
      expect(document.activeElement).toBe(byId("box"));
      expect(clicks).toEqual([]);
    },
  );

  it("a checkbox is no box to write in: it gets the click", () => {
    clicks = draw('<input type="checkbox" id="box" data-shortcut="notes.find" />');
    pressAlt("b");
    expect(clicks).toEqual(["box"]);
  });

  it.each([
    ["disabled", (button: HTMLElement) => button.setAttribute("disabled", "")],
    ["busy", (button: HTMLElement) => button.setAttribute("aria-busy", "true")],
    ["aria-disabled", (button: HTMLElement) => button.setAttribute("aria-disabled", "true")],
    ["not visible", (button: HTMLElement) => (button.style.display = "none")],
    ["inert", (button: HTMLElement) => button.parentElement?.setAttribute("inert", "")],
    [
      "not there (RF-TE-27: without the permission it is not drawn)",
      (button: HTMLElement) => button.remove(),
    ],
  ])("%s: nothing happens", (_, change) => {
    change(byId("save"));
    expect(pressAlt("p").defaultPrevented).toBe(false);
    expect(clicks).toEqual([]);
  });

  it("with two buttons of the same action, the one that can be used", () => {
    clicks = draw(`
      <button id="photo" disabled data-shortcut="notes.save">Photo</button>
      <button id="confirm" data-shortcut="notes.save">Confirm</button>`);
    pressAlt("p");
    expect(clicks).toEqual(["confirm"]);
  });

  it("what has no button runs its own", () => {
    expect(pressAlt("0").defaultPrevented).toBe(true);
    expect(ran).toEqual(["menu"]);
  });

  it("what is of a row looks for its button there; without a row, nothing", () => {
    pressAlt("x");
    expect(clicks).toEqual(["delete-two"]);
    start({ row: () => null });
    expect(pressAlt("x").defaultPrevented).toBe(false);
    expect(clicks).toEqual(["delete-two"]);
  });
});

describe("RF-TE-20: only Alt and the key", () => {
  it.each<[string, KeyboardEventInit]>([
    ["AltGr (Ctrl + Alt)", { altKey: true, ctrlKey: true }],
    ["Alt + Shift", { altKey: true, shiftKey: true }],
    ["the letter alone", {}],
  ])("%s is not a shortcut: the key goes on", (_, held) => {
    expect(press("p", held).defaultPrevented).toBe(false);
    expect(clicks).toEqual([]);
  });

  it("a key that is nobody's goes on, and so does one somebody already used", () => {
    expect(pressAlt("j").defaultPrevented).toBe(false);
    const use = (event: Event): void => event.preventDefault();
    stop();
    addEventListener("keydown", use, true);
    start();
    pressAlt("p");
    removeEventListener("keydown", use, true);
    expect(clicks).toEqual([]);
  });

  it("RF-TE-01: off, it does nothing; stopped, neither", () => {
    start({ isOn: () => false });
    expect(pressAlt("p").defaultPrevented).toBe(false);
    start();
    stop();
    expect(pressAlt("p").defaultPrevented).toBe(false);
    expect(clicks).toEqual([]);
  });
});

describe("RF-TE-13: a held key acts once", () => {
  it("its repeats do nothing, and nobody else gets them", () => {
    pressAlt("p");
    for (let i = 0; i < 5; i += 1) expect(pressAlt("p", { repeat: true }).defaultPrevented).toBe(true);
    expect(clicks).toEqual(["save"]);
    pressAlt("p");
    expect(clicks).toEqual(["save", "save"]);
  });

  it("Alt let go first: the letter still held writes nothing, also if the shortcuts started again; pressed again, it writes", () => {
    pressAlt("b");
    release("Alt");
    start();
    expect(press("b", { repeat: true }).defaultPrevented).toBe(true);
    expect(press("b").defaultPrevented).toBe(false);
  });

  it("held since before its button could be used, it does not press it later", () => {
    byId("save").setAttribute("disabled", "");
    pressAlt("p");
    byId("save").removeAttribute("disabled");
    expect(pressAlt("p", { repeat: true }).defaultPrevented).toBe(false);
    expect(clicks).toEqual([]);
  });
});

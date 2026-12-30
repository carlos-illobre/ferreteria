// RF-TE-04, RF-TE-05 (CU-24, ADR-0058 §2): the lines of a screen, what is side by side, and a row with its buttons.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, markedId, menuHtml, press, rowsHtml, host, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

// Presses each key and says what was marked after it.
const walk = (...keys: string[]): (string | undefined)[] =>
  keys.map((key) => {
    press(`Arrow${key}`);
    return markedId();
  });

describe("RF-TE-05: side by side", () => {
  const line = (html: string): string => `<p data-line>${html}</p>`;

  it("← and → go along the line; ↓, to the nearest of the next one", () => {
    draw(`${line('<button id="a">A</button><button id="b">B</button><button id="c">C</button>')}
      ${line('<button id="d">D</button><button id="e">E</button>')}`);
    expect(walk("Down", "Right", "Down", "Left", "Up")).toEqual(["a", "b", "e", "d", "a"]);
  });

  it("↓ passes over a line with nothing but its help, and ↑ stops at it; with company, it is the last choice", () => {
    const help = (id: string): string => `<button id="${id}" data-help>?</button>`;
    draw(`<button id="a">A</button>${help("h")}<button id="b">B</button>
      ${line(`${help("i")}<button id="c">C</button>`)}`);
    expect(walk("Down", "Down", "Down", "Left", "Up", "Up")).toEqual(["a", "b", "c", "i", "b", "h"]);
  });

  it("↓ stays with nothing but help under it", () => {
    draw('<button id="a">A</button><button id="h" data-help>?</button>');
    expect(walk("Down", "Down")).toEqual(["a", "a"]);
  });

  it("at the end of a line, what is there on the screen", () => {
    draw(`<button id="a">A</button><button id="b">B</button><button id="far">Far</button>`);
    const place = (id: string, x: number, y: number): void => {
      byId(id).getBoundingClientRect = () => new DOMRect(x, y, 100, 40);
    };
    place("a", 0, 0);
    place("b", 0, 60);
    place("far", 300, 70);
    expect(walk("Down", "Right", "Left")).toEqual(["a", "far", "b"]);
  });

  it("what a list has scrolled out of sight is not there", () => {
    draw(menuHtml + rowsHtml);
    document.elementFromPoint = () => null;
    expect(walk("Down", "Left")).toEqual(["one", "one"]);
    document.elementFromPoint = () => document.body;
  });

  it("↑ stops at the «?» of a title, though a row scrolled out of sight is where it is", () => {
    draw(
      `<ul><li id="row" data-mark>Row</li></ul><button id="h" data-help>?</button><button id="b">B</button>`,
    );
    const [row, help] = [byId("row"), byId("h")];
    const place = help.getBoundingClientRect();
    row.getBoundingClientRect = () => place;
    document.elementFromPoint = (_, y) => (y < place.bottom ? help : document.body);
    expect(walk("Down", "Down", "Up")).toEqual(["row", "b", "h"]);
    document.elementFromPoint = () => document.body;
  });
});

describe("RF-TE-04: a row and its buttons", () => {
  const row = (id: string, more = ""): string =>
    `<li id="${id}" data-mark ${more}><a href="#" data-mark-main>${id}</a><button id="${id}-copy">Copy</button>
      <span data-steps><button>−</button><input id="${id}-box" /><button>+</button></span></li>`;

  it("→ goes over what it has, and ← back to it; ↑ and ↓, from any, to the next row", () => {
    draw(menuHtml + row("one") + row("two"));
    expect(walk("Down", "Right", "Down", "Right", "Left", "Left")).toEqual([
      "one",
      "one-copy",
      "two",
      "two-copy",
      "two",
      "tasks",
    ]);
  });

  it("of a quantity, its box is enough", () => {
    draw(row("one"));
    walk("Down", "Right", "Right");
    expect(document.activeElement?.id).toBe("one-box");
  });

  it("a whole one is one thing: what it has is in what Enter opens", () => {
    draw(menuHtml + row("one", "data-mark-whole"));
    expect(walk("Down", "Right")).toEqual(["one", "one"]);
  });
});

describe("RF-TE-04: what it stops at", () => {
  it("not at what is off, hidden or inert", () => {
    draw(`<button id="pay">Pay</button>
      <button id="off" data-mark disabled>Off</button>
      <p id="hidden" data-mark style="display: none">Hidden</p>
      <div inert><p id="inert" data-mark>Inert</p></div>
      <p id="last" data-mark>Last</p>`);
    expect(walk("Down", "Down", "Up")).toEqual(["last", "last", "pay"]);
  });

  it("a button that goes off loses the mark, and does not have it again by itself", async () => {
    draw('<p id="one" data-mark>One</p><button id="pay">Pay</button>');
    walk("Down", "Down");
    byId<HTMLButtonElement>("pay").disabled = true;
    await seen();
    byId<HTMLButtonElement>("pay").disabled = false;
    expect(markedId()).toBeUndefined();
  });
});

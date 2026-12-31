// RF-TE-03, RF-TE-07 (ADR-0058 §2)
// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { isKeyOfField } from "./boxes";
import { draw } from "./pageFixtures";

const box = (html: string): HTMLInputElement => {
  draw(html);
  return document.body.firstElementChild as HTMLInputElement;
};
// Which arrows the field keeps.
const kept = (field: Element): string =>
  ["Up", "Down", "Left", "Right"].filter((name) => isKeyOfField(field, `Arrow${name}`)).join(" ");

describe("RF-TE-07: the arrows inside a box", () => {
  it.each([
    '<input type="search" value="screw" />',
    '<input role="combobox" value="screw" />',
    "<span data-steps><input /></span>",
  ])("%s keeps ← and →: with ↑ and ↓ one leaves it", (html) => {
    const field = box(html);
    expect(kept(field.querySelector("input") ?? field)).toBe("Left Right");
  });

  it("a search box with nothing written keeps none", () =>
    expect(kept(box('<input type="search" />'))).toBe(""));

  it.each([
    "<input />",
    '<input type="email" value="a" />',
    '<input type="radio" />',
    "<textarea></textarea>",
    "<select></select>",
    "<div contenteditable></div>",
    '<input type="number" />',
  ])("%s keeps the four", (html) => expect(kept(box(html))).toBe("Up Down Left Right"));

  it.each(["<button></button>", '<input type="checkbox" />', "<p contenteditable=false></p>"])(
    "%s keeps none",
    (html) => expect(kept(box(html))).toBe(""),
  );

  it("nothing with the cursor: none", () => expect(isKeyOfField(null, "ArrowUp")).toBe(false));
});

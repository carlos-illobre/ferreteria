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
    { value: "", at: 0, expected: "" },
    { value: "screw", at: 0, expected: "Right" },
    { value: "screw", at: 2, expected: "Left Right" },
    { value: "screw", at: 5, expected: "Left" },
  ])("«$value», cursor at $at: the text keeps «$expected»", ({ value, at, expected }) => {
    const field = box('<input type="search" />');
    field.value = value;
    field.setSelectionRange(at, at);
    expect(kept(field)).toBe(expected);
  });

  it("a box that does not say where the cursor is keeps ← and → while it has text", () => {
    const field = box('<input type="email" value="a" />');
    Object.defineProperty(field, "selectionStart", { value: null });
    expect(kept(field)).toBe("Left Right");
  });

  it.each([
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

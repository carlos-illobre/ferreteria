// RF-TE-20: a combination is written the same in the table and when it is pressed.
import { describe, expect, it } from "vitest";
import { comboOf, type KeyPress } from "./combo";
import { comboText } from "./comboText";
import { normalizeCombo } from "./normalizeCombo";

const pressed = (press: Partial<KeyPress>): string =>
  comboOf({ key: "", code: "", ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...press });

describe("comboOf", () => {
  it.each<[string, Partial<KeyPress>]>([
    ["Alt+O", { key: "ø", code: "KeyO", altKey: true }],
    ["Ctrl+Shift+1", { key: "!", code: "Digit1", ctrlKey: true, shiftKey: true }],
  ])("RF-TE-20: %s: letters and digits come from the physical key, modifiers in order", (combo, press) => {
    expect(pressed(press)).toBe(combo);
  });

  it.each<[string, Partial<KeyPress>]>([
    ["/", { key: "/", code: "Slash" }],
    ["Alt+Ñ", { key: "ñ", code: "Semicolon", altKey: true }],
    ["Alt+.", { key: ".", code: "Period", altKey: true }],
    ["Meta+ArrowDown", { key: "ArrowDown", code: "ArrowDown", metaKey: true }],
    ["Enter", { key: "Enter", code: "NumpadEnter" }],
  ])("%s: any other key, by its name", (combo, press) => {
    expect(pressed(press)).toBe(combo);
  });

  it("RF-TE-20: AltGr arrives as Ctrl + Alt, which is not Alt", () => {
    expect(pressed({ key: "@", code: "KeyQ", ctrlKey: true, altKey: true })).toBe("Ctrl+Alt+Q");
  });

  it("RF-TE-20: Alt and the number pad write a character (Alt + 64 is @): not Alt and a digit", () => {
    expect(pressed({ key: "6", code: "Numpad6", altKey: true })).toBe("Alt+Numpad6");
  });
});

describe("normalizeCombo", () => {
  it.each([
    ["shift+alt+o", "Alt+Shift+O"],
    ["ctrl+Tab", "Ctrl+Tab"],
    ["f5", "F5"],
    ["arrowdown", "ArrowDown"],
    ["pagedown", "PageDown"],
    ["Alt+.", "Alt+."],
    ["alt+ñ", "Alt+Ñ"],
    ["shift+alt++", "Alt+Shift++"],
    ["", ""],
  ])("«%s» → «%s»", (written, combo) => {
    expect(normalizeCombo(written)).toBe(combo);
  });
});

it("CU-24: a person reads «Alt + K»", () => {
  expect(comboText("Alt+K")).toBe("Alt + K");
  expect(comboText("Escape")).toBe("Escape");
});

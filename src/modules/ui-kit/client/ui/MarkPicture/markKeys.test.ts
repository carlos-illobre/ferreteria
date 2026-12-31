// RF-EM-04: the keys of the drawing over a picture.
import { expect, it } from "vitest";
import { markKeys } from "./markKeys";

const press = (key: string, more: Partial<KeyboardEvent> = {}): Parameters<typeof markKeys.isUndo>[0] => ({
  ...{ key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, isComposing: false },
  ...more,
});

it("RF-EM-04: Ctrl + Z undoes, on any keyboard; no other key does", () => {
  expect(markKeys.isUndo(press("z", { ctrlKey: true }))).toBe(true);
  expect(markKeys.isUndo(press("Z", { metaKey: true }))).toBe(true);
  const others = [
    press("z"),
    press("y", { ctrlKey: true }),
    press("Z", { ctrlKey: true, shiftKey: true }),
    press("z", { ctrlKey: true, altKey: true }),
  ];
  expect(others.filter(markKeys.isUndo)).toEqual([]);
});

it("RF-EM-04: Enter and Esc leave the text; not the Enter that chooses a word", () => {
  expect(["Enter", "Escape", "a"].map((key) => markKeys.leavesText(press(key)))).toEqual([true, true, false]);
  expect(markKeys.leavesText(press("Enter", { isComposing: true }))).toBe(false);
});
